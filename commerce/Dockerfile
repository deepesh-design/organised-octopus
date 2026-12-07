FROM node:24-bookworm-slim
WORKDIR /app
COPY db.mjs server.mjs admin.mjs catalog.json schema.mjs service.mjs ./
ENV HOST=0.0.0.0 PORT=8787 COMMERCE_DB=/data/store.sqlite
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 8787
CMD ["node", "server.mjs"]
