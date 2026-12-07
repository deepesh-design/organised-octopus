import { randomBytes, randomUUID, createHmac, timingSafeEqual } from 'node:crypto';

export function createCommerce({ env, db, transaction, queueMail, allowLive = false }) {
  const origins = (env.STOREFRONT_ORIGIN || 'https://organisedoctopus.com').split(',').map(origin => origin.trim());
  const shipping = Number(env.SHIPPING_PAISE);
  const checkoutEnabled = Boolean(
    (env.RAZORPAY_KEY_ID?.startsWith('rzp_test_') || (allowLive && env.RAZORPAY_KEY_ID?.startsWith('rzp_live_'))) && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET &&
    env.SHIPPING_PAISE && Number.isSafeInteger(shipping) && shipping >= 0 && shipping <= 10000000
  );

  class RequestError extends Error {
    constructor(status, message) {
      super(message);
      this.status = status;
    }
  }
  function requireValue(condition, status, message) {
    if (!condition) throw new RequestError(status, message);
  }
  function signMatches(secret, data, signature) {
    if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/i.test(signature)) return false;
    const expected = createHmac('sha256', secret).update(data).digest();
    return timingSafeEqual(expected, Buffer.from(signature, 'hex'));
  }
  async function body(req) {
    const parts = [];
    let size = 0;
    for await (const part of req.body ?? []) {
      size += part.length;
      requireValue(size <= 65536, 413, 'Request too large.');
      parts.push(part);
    }
    return Buffer.concat(parts);
  }
  function parse(raw) {
    try {
      const data = JSON.parse(raw);
      if (data && typeof data === 'object' && !Array.isArray(data)) return data;
    } catch {}
    throw new RequestError(400, 'Invalid request.');
  }
  async function razorpay(path, data) {
    const response = await fetch('https://api.razorpay.com/v1/' + path, {
      method: data ? 'POST' : 'GET',
      headers: {
        Authorization: 'Basic ' + Buffer.from(env.RAZORPAY_KEY_ID + ':' + env.RAZORPAY_KEY_SECRET).toString('base64'),
        'Content-Type': 'application/json'
      },
      body: data ? JSON.stringify(data) : undefined,
      signal: AbortSignal.timeout(10000)
    });
    requireValue(response.ok, 502, 'Payment provider is unavailable. Please try again later.');
    return response.json();
  }

  function getOrder(token) {
    const order = typeof token === 'string' && db.prepare('SELECT * FROM orders WHERE token = ?').get(token);
    requireValue(order, 404, 'Order not found.');
    return order;
  }
  function publicOrder(order) {
    return { reference: order.id, status: order.status, tracking: order.tracking, total: order.total };
  }
  function markPaid(payment) {
    if (!payment || payment.status !== 'captured') return;
    transaction(() => {
      const order = db.prepare('SELECT * FROM orders WHERE gateway = ?').get(payment.order_id);
      if (!order || order.status !== 'pending') return;
      requireValue(payment.amount === order.total && payment.currency === 'INR', 409, 'Payment total mismatch.');
      db.prepare("UPDATE orders SET payment=?, status='paid' WHERE id=?").run(payment.id, order.id);
      queueMail(order, 'paid', 'Your Organised Octopus order is confirmed', 'We received payment for order ' + order.id + '.');
    });
  }

  async function startOrder(data) {
    requireValue(checkoutEnabled, 503, 'Checkout is currently unavailable.');
    const { email, address, items } = data;
    requireValue(typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 400, 'Enter a valid email.');
    requireValue(address && ['name','line','city','state','pin','phone'].every(key =>
      typeof address[key] === 'string' && address[key].trim() && address[key].length <= 200) &&
      /^\d{6}$/.test(address.pin) && /^\+?[\d ()-]{8,20}$/.test(address.phone), 400, 'Enter a complete Indian delivery address and phone number.');
    requireValue(Array.isArray(items) && items.length > 0 && items.length <= 15, 400, 'Choose items before checkout.');
    const id = randomUUID();
    const token = randomBytes(32).toString('hex');
    const reserved = transaction(() => {
      const seen = new Set();
      const lines = items.map(item => {
        requireValue(item && typeof item.slug === 'string' && !seen.has(item.slug) &&
          Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 10, 400, 'Invalid cart item.');
        seen.add(item.slug);
        const product = db.prepare('SELECT * FROM products WHERE slug = ?').get(item.slug);
        requireValue(product?.price > 0 && product.stock >= item.quantity, 409, 'An item is no longer available in that quantity.');
        db.prepare('UPDATE products SET stock = stock - ? WHERE slug = ?').run(item.quantity, item.slug);
        return { slug: item.slug, name: product.name, price: product.price, quantity: item.quantity };
      });
      const total = shipping + lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
      requireValue(data.expectedTotal === total, 409, 'The cart total changed. Reload to see current prices.');
      const delivery = Object.fromEntries(['name','line','city','state','pin','phone'].map(key => [key, address[key].trim()]));
      db.prepare('INSERT INTO orders(id,token,email,address,lines,total) VALUES (?,?,?,?,?,?)')
        .run(id, token, email, JSON.stringify(delivery), JSON.stringify(lines), total);
      return total;
    });
    // An ambiguous gateway failure keeps the reservation for merchant reconciliation.
    const gateway = await razorpay('orders', { amount: reserved, currency: 'INR', receipt: id });
    requireValue(/^order_[A-Za-z0-9]+$/.test(gateway.id) && gateway.amount === reserved && gateway.currency === 'INR',
      502, 'Payment provider returned an unexpected order.');
    db.prepare('UPDATE orders SET gateway = ? WHERE id = ?').run(gateway.id, id);
    return { token, key: env.RAZORPAY_KEY_ID, gateway: gateway.id, total: reserved };
  }

  function admin(data) {
    if (data.action === 'orders') {
      return db.prepare('SELECT id,created,status,total,gateway,payment FROM orders ORDER BY created DESC LIMIT 100').all();
    }
    if (data.action === 'set-product') {
      requireValue(typeof data.slug === 'string' && Number.isSafeInteger(data.price) &&
        data.price >= 0 && data.price <= 100000000 && Number.isSafeInteger(data.stock) &&
        data.stock >= 0 && (data.price > 0 || data.stock === 0), 400, 'Invalid price or stock.');
      requireValue(db.prepare('SELECT slug FROM products WHERE slug=?').get(data.slug), 404, 'Unknown product.');
      db.prepare('UPDATE products SET price=?, stock=? WHERE slug=?').run(data.price || null, data.stock, data.slug);
      return { updated: true };
    }
    requireValue(typeof data.id === 'string', 400, 'Order reference required.');
    const order = db.prepare('SELECT * FROM orders WHERE id=?').get(data.id);
    requireValue(order, 404, 'Order not found.');
    if (data.action === 'order') {
      const { token, ...details } = order;
      return details;
    }
    requireValue(data.action === 'ship', 400, 'Unknown action.');
    let url;
    try { url = new URL(data.tracking); } catch {}
    requireValue(url?.protocol === 'https:' && !url.username && !url.password, 400, 'Enter an HTTPS carrier tracking URL.');
    transaction(() => {
      requireValue(order.status === 'paid', 409, 'Only paid orders can be shipped.');
      db.prepare("UPDATE orders SET status='shipped', tracking=? WHERE id=?").run(url.href, order.id);
      queueMail(order, 'shipped', 'Your Organised Octopus order has shipped', 'Order ' + order.id + ' has shipped. Carrier tracking: ' + url.href);
    });
    return { updated: true };
  }

  async function route(req, path) {
    if (req.method === 'GET' && path === '/catalog') {
      return { products: db.prepare('SELECT * FROM products ORDER BY name').all(), checkoutEnabled, shipping: checkoutEnabled ? shipping : null };
    }
    requireValue(req.method === 'POST', 404, 'Page not found.');
    const raw = await body(req);
    if (path === '/razorpay/webhook') {
      requireValue(checkoutEnabled && signMatches(env.RAZORPAY_WEBHOOK_SECRET, raw, req.headers.get('x-razorpay-signature')), 401, 'Invalid webhook signature.');
      const event = parse(raw);
      if (event.event === 'payment.captured') markPaid(event.payload?.payment?.entity);
      return { received: true };
    }
    const data = parse(raw);
    if (path === '/admin') {
      const secret = env.COMMERCE_ADMIN_TOKEN;
      const supplied = req.headers.get('authorization') || '';
      const digest = text => createHmac('sha256', secret).update(text).digest();
      requireValue(secret && timingSafeEqual(digest('Bearer ' + secret), digest(supplied)), 401, 'Unauthorized.');
      return admin(data);
    }
    if (path === '/orders') return startOrder(data);
    if (path === '/status') return publicOrder(getOrder(data.token));
    if (path === '/verify') {
      requireValue(checkoutEnabled, 503, 'Checkout is currently unavailable.');
      const order = getOrder(data.token);
      const paymentId = data.razorpay_payment_id;
      requireValue(order.gateway && typeof paymentId === 'string' && /^pay_[A-Za-z0-9]+$/.test(paymentId) &&
        order.gateway === data.razorpay_order_id &&
        signMatches(env.RAZORPAY_KEY_SECRET, order.gateway + '|' + paymentId, data.razorpay_signature), 400, 'Unable to verify payment.');
      const payment = await razorpay('payments/' + paymentId);
      requireValue(payment.order_id === order.gateway && payment.id === paymentId, 409, 'Payment does not match the order.');
      markPaid(payment);
      return publicOrder(getOrder(data.token));
    }
    throw new RequestError(404, 'Page not found.');
  }

  let mailing = false;
  async function sendQueuedMail() {
    if (mailing || !env.RESEND_API_KEY || !env.ORDER_EMAIL_FROM) return;
    mailing = true;
    try {
      // Resend retains idempotency keys for 24 hours. Older unsent mail needs operator review.
      for (const mail of db.prepare("SELECT * FROM mail WHERE sent IS NULL AND created > datetime('now','-23 hours') ORDER BY created LIMIT 25").all()) {
        try {
          const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': mail.id },
            body: JSON.stringify({ from: env.ORDER_EMAIL_FROM, to: [mail.recipient], subject: mail.subject, text: mail.body }),
            signal: AbortSignal.timeout(7500)
          });
          if (response.ok) db.prepare('UPDATE mail SET sent=CURRENT_TIMESTAMP WHERE id=?').run(mail.id);
          else console.error('Email provider rejected message', mail.id, response.status);
        } catch {
          console.error('Email request failed', mail.id);
        }
      }
    } finally {
      mailing = false;
    }
  }
  async function fetchRequest(req) {
    const origin = req.headers.get('origin');
    const path = new URL(req.url).pathname;
    const headers = new Headers({
      'Cache-Control': 'no-store', 'Vary': 'Origin',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    if (origins.includes(origin)) headers.set('Access-Control-Allow-Origin', origin);
    try {
      requireValue(!origin || origins.includes(origin), 403, 'Origin not allowed.');
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
      if (req.method === 'POST' && path !== '/razorpay/webhook') {
        requireValue(/^application\/json(?:;|$)/i.test(req.headers.get('content-type') || ''), 415, 'Send JSON.');
      }
      return Response.json(await route(req, path), { headers });
    } catch (error) {
      if (!error.status) console.error('Commerce request failed', path, error.name);
      return Response.json({ error: error.status ? error.message : 'Store service is temporarily unavailable.' },
        { status: error.status || 503, headers });
    }
  }
  return { fetch: fetchRequest, sendQueuedMail };
}
