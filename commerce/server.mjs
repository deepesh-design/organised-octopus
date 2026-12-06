import { createServer } from 'node:http';
import { randomBytes, randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import { db, transaction, queueMail } from './db.mjs';

const env = process.env;
const origins = (env.STOREFRONT_ORIGIN || 'https://organisedoctopus.com').split(',').map(origin => origin.trim());
const shipping = Number(env.SHIPPING_PAISE);
const checkoutEnabled = Boolean(
  env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET && env.RAZORPAY_WEBHOOK_SECRET &&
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
  for await (const part of req) {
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

async function route(req, path) {
  if (req.method === 'GET' && path === '/catalog') {
    return { products: db.prepare('SELECT * FROM products ORDER BY name').all(), checkoutEnabled, shipping: checkoutEnabled ? shipping : null };
  }
  requireValue(req.method === 'POST', 404, 'Page not found.');
  const raw = await body(req);
  if (path === '/razorpay/webhook') {
    requireValue(checkoutEnabled && signMatches(env.RAZORPAY_WEBHOOK_SECRET, raw, req.headers['x-razorpay-signature']), 401, 'Invalid webhook signature.');
    const event = parse(raw);
    if (event.event === 'payment.captured') markPaid(event.payload?.payment?.entity);
    return { received: true };
  }
  const data = parse(raw);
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
setInterval(() => void sendQueuedMail().catch(() => console.error('Email queue unavailable')), 30000).unref();

createServer(async (req, res) => {
  const origin = req.headers.origin;
  const path = req.url?.split('?')[0];
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin');
  if (origins.includes(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/json');
  try {
    requireValue(!origin || origins.includes(origin), 403, 'Origin not allowed.');
    if (req.method === 'OPTIONS') {
      res.writeHead(204).end();
      return;
    }
    if (req.method === 'POST' && path !== '/razorpay/webhook') {
      requireValue(/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''), 415, 'Send JSON.');
    }
    res.end(JSON.stringify(await route(req, path)));
  } catch (error) {
    if (!error.status) console.error('Commerce request failed', path, error.name);
    res.writeHead(error.status || 503).end(JSON.stringify({ error: error.status ? error.message : 'Store service is temporarily unavailable.' }));
  }
}).listen(Number(env.PORT || 8787), env.HOST || '127.0.0.1');
