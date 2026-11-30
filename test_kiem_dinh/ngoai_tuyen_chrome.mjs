// Chạy tay: node test_kiem_dinh/ngoai_tuyen_chrome.mjs "<thư mục dự án>" "<thư mục hồ sơ Chrome tạm>"
// Kiểm thử chạy không cần mạng: Chrome headless qua CDP. Bước: mở trang (có máy chủ) -> chờ service worker
// -> tắt máy chủ -> tải lại -> kiểm tra trang, engine, worker phân tích vẫn chạy.
import { spawn } from 'node:child_process';
const PORT = 8092, CDP = 9333;
const server = spawn(process.execPath, ['scripts/may_chu_web.js', String(PORT)], { cwd: process.argv[2], stdio: 'ignore' });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${CDP}`, `--user-data-dir=${process.argv[3]}`, 'about:blank'], { stdio: 'ignore' });
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
await ngu(2500);
const tabs = await (await fetch(`http://127.0.0.1:${CDP}/json`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const cho = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && cho.has(d.id)) { cho.get(d.id)(d); cho.delete(d.id); } };
const goi = (method, params = {}) => new Promise((r) => { const i = ++id; cho.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const danh = async (expr) => (await goi('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
await goi('Page.enable');
await goi('Page.navigate', { url: `http://localhost:${PORT}/web/` });
await ngu(4000);
const sw = await danh(`(async()=>{const r=await navigator.serviceWorker.ready; await new Promise(s=>setTimeout(s,1500)); const k=await caches.keys(); const c=k.length?(await (await caches.open(k[0])).keys()).length:0; return {active:!!r.active, keys:k, soTep:c}})()`);
console.log('Có mạng:', JSON.stringify(sw));
server.kill(); await ngu(800);
const thu = await fetch(`http://localhost:${PORT}/web/`).then(() => 'máy chủ còn chạy').catch(() => 'máy chủ đã tắt');
console.log(thu);
await goi('Page.reload', { ignoreCache: false });
await ngu(4000);
const sau = await danh(`(async()=>{
  const ok = document.querySelector('main') ? document.querySelector('main').innerText.slice(0,80) : null;
  const eng = await import('../src/engine.js'); const t = eng.taoVanMoi(0); const ds = eng.nuocHopLe(t,[6,6]);
  // Thử worker phân tích
  const w = new Worker(new URL('./worker.js', location.href), {type:'module'});
  const kq = await new Promise((res)=>{ w.onmessage=(e)=>res(e.data); w.onerror=(e)=>res({loi:String(e.message)}); w.postMessage({loai:'moPhong', tt:t, g:[6,6], seed:1, tu:0, den:2, maViec:1}); setTimeout(()=>res({loi:'quá giờ'}),20000); });
  return {trang: ok, soNuoc66: ds.length, worker: kq.sl ? 'chạy được, n='+kq.sl.n : kq.loi};
})()`);
console.log('Mất mạng:', JSON.stringify(sau));
ws.close(); chrome.kill(); process.exit(0);
