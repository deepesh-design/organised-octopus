import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { db, transaction, queueMail } from './db.mjs';
import { createCommerce } from './service.mjs';

const env = process.env;
const service = createCommerce({ env, db, transaction, queueMail, allowLive: true });
setInterval(() => void service.sendQueuedMail().catch(() => console.error('Email queue unavailable')), 30000).unref();

createServer(async (req, res) => {
  try {
    const request = new Request(new URL(req.url, 'http://localhost'), {
      method: req.method, headers: req.headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : Readable.toWeb(req),
      duplex: 'half'
    });
    const response = await service.fetch(request);
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(400).end();
  }
}).listen(Number(env.PORT || 8787), env.HOST || '127.0.0.1');
