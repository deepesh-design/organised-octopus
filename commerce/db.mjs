import { schema } from './schema.mjs';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';

export const db = new DatabaseSync(process.env.COMMERCE_DB || new URL('./store.sqlite', import.meta.url).pathname);
db.exec(`
  PRAGMA busy_timeout = 5000;
  PRAGMA journal_mode = WAL;
`);
db.exec(schema);
const insert = db.prepare('INSERT OR IGNORE INTO products(slug,name) VALUES (?,?)');
for (const { slug, name } of JSON.parse(readFileSync(new URL('./catalog.json', import.meta.url)))) {
  insert.run(slug, name);
}

export function transaction(callback) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = callback();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

export function queueMail(order, type, subject, message) {
  const storefront = (process.env.STOREFRONT_ORIGIN || 'https://organisedoctopus.com').split(',')[0].trim();
  const tracking = new URL('/order-status.html', storefront);
  tracking.hash = order.token;
  db.prepare('INSERT OR IGNORE INTO mail(id,recipient,subject,body) VALUES (?,?,?,?)')
    .run(order.id + '/' + type, order.email, subject, message + '\n\nView your order: ' + tracking.href);
}
