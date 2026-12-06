(() => {
  // Set this to the HTTPS backend URL after deployment.
  const api = '';
  const checkout = document.querySelector('#oo-checkout');
  const product = document.querySelector('[data-commerce-product]');
  const status = document.querySelector('#oo-order-status');
  const cartKey = 'oo-commerce-cart';
  const tokenKey = 'oo-order-token';
  const money = (paise) => new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR'
  }).format(paise / 100);

  async function call(path, payload) {
    if (!api) throw new Error('Online checkout is currently unavailable.');
    const response = await fetch(api + path, payload ? {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    } : {});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Please try again later.');
    return data;
  }
  function readCart() {
    try {
      const items = JSON.parse(localStorage.getItem(cartKey) || '[]');
      return Array.isArray(items) ? items : [];
    } catch { return []; }
  }
  function checkoutScript() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = resolve;
      script.onerror = () => { script.remove(); reject(new Error('Could not load Razorpay.')); };
      document.head.append(script);
    });
  }
  async function renderProduct() {
    if (!api) return;
    const data = await call('/catalog');
    const item = data.products.find(({ slug }) => slug === product.dataset.commerceProduct);
    if (!data.checkoutEnabled || !item?.price || !item.stock) return;
    product.nextElementSibling.hidden = true;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'oo-bar oo-bar--solid';
    button.textContent = 'Add to cart · ' + money(item.price);
    button.addEventListener('click', () => {
      const items = readCart();
      const existing = items.find(line => line.slug === item.slug);
      if (existing) existing.quantity = Math.min(existing.quantity + 1, 10, item.stock);
      else items.push({ slug: item.slug, quantity: 1 });
      localStorage.setItem(cartKey, JSON.stringify(items));
      location.assign('/checkout.html');
    });
    product.append(button);
  }
  async function renderCheckout() {
    const feedback = checkout.querySelector('[role=status]');
    const form = checkout.querySelector('form');
    const list = checkout.querySelector('ul');
    const data = await call('/catalog');
    if (!data.checkoutEnabled) throw new Error('Online checkout is currently unavailable.');
    let items = readCart();
    function render() {
      list.replaceChildren();
      let total = 0;
      let valid = items.length > 0;
      for (const line of items) {
        const item = data.products.find(({ slug }) => slug === line.slug);
        const available = item?.price > 0 && item.stock >= line.quantity;
        if (!available) valid = false;
        else total += item.price * line.quantity;
        const row = document.createElement('li');
        row.textContent = (item?.name || 'Product') + ' × ' + line.quantity + (available ? ' · ' + money(item.price * line.quantity) : ' · Unavailable');
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'Remove';
        remove.addEventListener('click', () => {
          items = items.filter(({ slug }) => slug !== line.slug);
          localStorage.setItem(cartKey, JSON.stringify(items));
          render();
        });
        row.append(' ', remove);
        list.append(row);
      }
      form.hidden = !valid;
      feedback.textContent = valid ? 'Delivery ' + money(data.shipping) + ' · Total ' + money(total + data.shipping) :
        items.length ? 'Remove unavailable items to continue.' : 'Your cart is empty.';
      return total + data.shipping;
    }
    render();
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const button = form.querySelector('button[type=submit]');
      button.disabled = true;
      const values = Object.fromEntries(new FormData(form));
      const delivery = { ...values };
      delete delivery.email;
      try {
        await checkoutScript();
        const order = await call('/orders', { items, email: values.email, address: delivery, expectedTotal: render() });
        sessionStorage.setItem(tokenKey, order.token);
        const track = () => location.assign('/order-status.html');
        new window.Razorpay({
          key: order.key, order_id: order.gateway, amount: order.total, currency: 'INR',
          name: 'Organised Octopus',
          prefill: { email: values.email, name: values.name, contact: values.phone },
          modal: { ondismiss: track },
          handler: async result => {
            try {
              const verified = await call('/verify', { ...result, token: order.token });
              if (verified.status !== 'pending') localStorage.removeItem(cartKey);
            } finally { track(); }
          }
        }).open();
      } catch (error) {
        feedback.textContent = error.message;
        button.disabled = false;
      }
    });
  }
  async function renderStatus() {
    const token = location.hash.slice(1) || sessionStorage.getItem(tokenKey);
    const feedback = status.querySelector('[role=status]');
    if (!/^[a-f0-9]{64}$/.test(token || '')) {
      feedback.textContent = 'Open the order link from your confirmation email.';
      return;
    }
    sessionStorage.setItem(tokenKey, token);
    if (location.hash) history.replaceState(null, '', location.pathname);
    async function refresh() {
      const order = await call('/status', { token });
      const labels = { pending: 'Awaiting payment confirmation', paid: 'Payment received', shipped: 'Shipped' };
      feedback.textContent = labels[order.status] + ' · Order ' + order.reference;
      if (order.tracking) {
        const link = status.querySelector('a[data-tracking]');
        link.href = order.tracking;
        link.hidden = false;
      }
    }
    status.querySelector('button').addEventListener('click', () => refresh().catch(error => {
      feedback.textContent = error.message;
    }));
    await refresh();
  }

  if (api && !checkout && !status) {
    call('/catalog').then(data => {
      if (!data.checkoutEnabled) return;
      const available = new Set(data.products.filter(item => item.price > 0 && item.stock > 0).map(item => item.slug));
      function updateBadges() {
        document.querySelectorAll('a.oo-stock-link').forEach(link => {
          const slug = new URL(link.href).pathname.split('/').pop().replace(/\.html$/, '');
          const badge = link.querySelector('.oo-stock-badge');
          if (!badge) return;
          const sellable = available.has(slug);
          badge.hidden = sellable;
          if (sellable) link.setAttribute('aria-label', link.querySelector('img')?.alt || 'View piece');
        });
      }
      updateBadges();
      new MutationObserver(updateBadges).observe(document.body, { childList: true, subtree: true });
    }).catch(() => {});
  }
  if (product) renderProduct().catch(() => {});
  const page = checkout || status;
  if (page) (checkout ? renderCheckout() : renderStatus()).catch(error => {
    page.querySelector('[role=status]').textContent = error.message;
  });
})();
