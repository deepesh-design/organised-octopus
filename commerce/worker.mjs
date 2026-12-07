import { DurableObject } from 'cloudflare:workers';
import catalog from './catalog.json';
import { schema } from './schema.mjs';
import { createCommerce } from './service.mjs';

export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec(schema);
    ctx.storage.transactionSync(() => {
      if (ctx.storage.kv.get('seeded')) return;
      for (const { slug, name } of catalog) {
        sql.exec('INSERT OR IGNORE INTO products(slug,name) VALUES (?,?)', slug, name);
      }
      ctx.storage.kv.put('seeded', true);
    });
    const db = {
      prepare(query) {
        return {
          get: (...args) => sql.exec(query, ...args).toArray()[0],
          all: (...args) => sql.exec(query, ...args).toArray(),
          run: (...args) => sql.exec(query, ...args).toArray()
        };
      }
    };
    const storefront = env.STOREFRONT_ORIGIN.split(',')[0].trim();
    this.service = createCommerce({
      env, db, transaction: callback => ctx.storage.transactionSync(callback),
      queueMail(order, type, subject, message) {
        const tracking = new URL('/order-status.html', storefront);
        tracking.hash = order.token;
        sql.exec('INSERT OR IGNORE INTO mail(id,recipient,subject,body) VALUES (?,?,?,?)',
          order.id + '/' + type, order.email, subject, message + '\n\nView your order: ' + tracking.href);
      }
    });
  }

  fetch(request) {
    return this.service.fetch(request);
  }

  async flushMail() {
    await this.service.sendQueuedMail();
  }
}

export default {
  fetch(request, env) {
    return env.STORE.getByName('staging').fetch(request);
  },
  async scheduled(_event, env) {
    await env.STORE.getByName('staging').flushMail();
  }
};
