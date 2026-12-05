// headless 入口：node src/server.js（不带 Electron 窗口，浏览器访问控制台）
import { createApp } from './app.js';

// ── 摘掉系统代理环境变量（2026-12-05）────────────────────────────────────
// Node 26 在 NODE_USE_ENV_PROXY=1 时会读 HTTP_PROXY/HTTPS_PROXY。
// 本机设了这两项指向 127.0.0.1:7899（Clash），但代理进程经常没跑；
// 而 NO_PROXY 只放行了 localhost 和 api.deepseek.com，于是：
//   · QQ 图床（multimedia.nt.qq.com.cn / gchat.qpic.cn）
//   · QQ 群文件（tjc-download.ftn.qq.com）
//   · web_fetch 抓国内网页
// 全部走代理 → ECONNREFUSED → 「图片读不到 / 文件读不到 / 搜索挂」。
// 机器人主要流量（QQ 协议端 + DeepSeek + 硅基流动）都在国内直连更快，
// 所以启动时直接摘掉；需要代理的个别场景再单独配。
for (const key of ['HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy', 'ALL_PROXY', 'all_proxy']) {
  delete process.env[key];
}

process.on('unhandledRejection', (error) => console.error('[未处理异常]', error));
// 未捕获异常后进程处于未定义状态（定时器丢失/连接悬空），记录后退出，
// 交给外层（systemd/脚本守护）重启 —— 只打印不退出会"半死不活"地挂着
process.on('uncaughtException', (error) => {
  console.error('[未捕获异常]', error);
  process.exit(1);
});

const app = createApp();
app.start().catch((error) => {
  console.error('[启动失败]', error);
  process.exit(1);
});

process.on('SIGINT', async () => {
  console.log('退出中…');
  await app.stop();
  process.exit(0);
});
