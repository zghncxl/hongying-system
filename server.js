'use strict';
/**
 * 红鹰突击队实战应用管理系统 —— 独立服务入口
 * 零依赖 Node.js HTTP 服务：托管前端静态资源 + 提供全部 /api 接口。
 * 环境变量：PORT（默认 8080）、HOST（默认 127.0.0.1）、DATA_FILE（默认 ./data/app.json）
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const C = require('./src/core');
const { createApp } = require('./src/app');

function main() {
  const store = new C.Store(C.DATA_FILE);
  store.load();
  const handler = createApp(store);
  const server = http.createServer(handler);
  server.requestTimeout = 60000;
  server.headersTimeout = 30000;
  const PORT = parseInt(process.env.PORT || '8080', 10);
  const HOST = process.env.HOST || '0.0.0.0';

  server.on('error', (err) => {
    if (err && err.code === 'EADDRINUSE') {
      console.error(`端口 ${PORT} 已被占用，服务启动失败。`);
    } else {
      console.error('服务启动失败：', err);
    }
    process.exit(1);
  });

  server.listen(PORT, HOST, () => {
    const d = store.data;
    console.log(`红鹰独立系统已启动：http://${HOST}:${PORT}`);
    console.log(`数据文件：${C.DATA_FILE}`);
    console.log(`当前数据：人员 ${d.personnel.length} / 考核 ${d.assessments.length} / 账号 ${d.users.length} / 方案 ${d.dispatchPlans.length}`);
  });

  let closing = false;
  const shutdown = (sig) => {
    if (closing) return;
    closing = true;
    console.log(`收到 ${sig}，正在关闭服务...`);
    try {
      store.save();
    } catch (err) {
      console.error('保存数据失败：', err);
    }
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3000).unref();
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main();
