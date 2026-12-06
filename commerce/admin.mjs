import { db, transaction, queueMail } from './db.mjs';

const [command, id, value, quantity] = process.argv.slice(2);
function fail(message) {
  console.error(message);
  process.exit(1);
}
switch (command) {
  case 'catalog':
    console.table(db.prepare('SELECT * FROM products ORDER BY name').all());
    break;
  case 'set-product': {
    const price = Number(value);
    const stock = Number(quantity);
    if (!/^\d+$/.test(value || '') || !/^\d+$/.test(quantity || '') ||
        !Number.isSafeInteger(price) || price > 100000000 || !Number.isSafeInteger(stock) ||
        (stock > 0 && price === 0)) fail('Specify price in paise and units available.');
    if (!db.prepare('UPDATE products SET price=?,stock=? WHERE slug=?').run(price || null, stock, id).changes) fail('Unknown product.');
    break;
  }
  case 'orders':
    console.table(db.prepare('SELECT id,created,status,total,gateway,payment FROM orders ORDER BY created DESC LIMIT 100').all());
    break;
  case 'order': {
    const order = id && db.prepare('SELECT * FROM orders WHERE id=?').get(id);
    if (!order) fail('Unknown order.');
    console.log({ ...order, token: undefined, lines: JSON.parse(order.lines), address: JSON.parse(order.address) });
    break;
  }
  case 'ship': {
    let tracking;
    try { tracking = new URL(value); } catch { fail('Enter a carrier tracking URL.'); }
    if (tracking.protocol !== 'https:' || tracking.username || tracking.password) fail('Enter an HTTPS carrier tracking URL.');
    transaction(() => {
      const order = db.prepare('SELECT * FROM orders WHERE id=?').get(id);
      if (!order || order.status !== 'paid') throw new Error('Only paid orders can be shipped.');
      db.prepare("UPDATE orders SET status='shipped', tracking=? WHERE id=?").run(tracking.href, id);
      queueMail(order, 'shipped', 'Your Organised Octopus order has shipped', 'Order ' + id + ' has shipped. Carrier tracking: ' + tracking.href);
    });
    break;
  }
  case 'email-queue':
    console.table(db.prepare('SELECT id,created,sent FROM mail ORDER BY created DESC LIMIT 100').all());
    break;
  default:
    fail('Commands: catalog, set-product SLUG PRICE_PAISE STOCK, orders, order ID, ship ID TRACKING_URL, email-queue');
}
