# Ospec 协同工作台免编译生产容器（直接运行预打包产物 dist/workbench-app/server.mjs）
FROM node:22-slim

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3456
ENV HOST=0.0.0.0
ENV WORKBENCH_DB_PATH=/data/workbench.db

RUN apt-get update \
  && apt-get install -y --no-install-recommends git ca-certificates \
  && rm -rf /var/lib/apt/lists/*

COPY package.json ./
COPY dist/workbench-app ./dist/workbench-app

VOLUME ["/data"]
EXPOSE 3456

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3456) + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "/app/dist/workbench-app/server.mjs"]
