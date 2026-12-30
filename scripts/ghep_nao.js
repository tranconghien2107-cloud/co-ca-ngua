// Ghép nhiều bộ não (cùng cách mã hoá) thành một bộ não trung bình: nối các lớp ẩn lại, chia lớp ra cho số bộ não.
// Vì lớp ra là tuyến tính, bộ não ghép đoán đúng bằng trung bình các bộ não thành phần.
// Dùng: node scripts/ghep_nao.js --tu v009 --nao nao_009_tot,nao_010_tot --ten thu_ghep
import fs from 'node:fs';
import path from 'node:path';

const THU_MUC = 'tri_thuc/may_choi';
const arg = (k, md) => { const i = process.argv.indexOf('--' + k); return i < 0 ? md : process.argv[i + 1]; };
const doc = (ten) => JSON.parse(fs.readFileSync(path.join(THU_MUC, ten + '.json'), 'utf8'));
const goc = doc(arg('tu', 'v009'));
const ds = arg('nao', '').split(',').map((t) => doc(t).nao);
const k = ds.length;
// Bộ não không có đầu vào thêm (src/nao.js SO_THEM) thì thêm cột trọng số 0 để ghép được với bộ não có đầu vào thêm.
const D = Math.max(...ds.map((n) => n.soDauVao));
const dem = (n) => (n.soDauVao === D ? Array.from(n.W1) : Array.from({ length: n.soAn * D }, (_, t) => (t % D < n.soDauVao ? n.W1[Math.floor(t / D) * n.soDauVao + (t % D)] : 0)));
const nao = {
  soAn: ds.reduce((a, n) => a + n.soAn, 0),
  soDauVao: D,
  W1: ds.flatMap(dem),
  b1: ds.flatMap((n) => Array.from(n.b1)),
  W2: ds.flatMap((n) => Array.from(n.W2, (w) => w / k)),
  b2: ds.reduce((a, n) => a + n.b2, 0) / k,
};
const ten = arg('ten', 'thu_ghep');
fs.writeFileSync(path.join(THU_MUC, ten + '.json'), JSON.stringify({ ...goc, ten, nao, thanhTich: [], moTa: `Máy ghép trọng số ${goc.ten} với trung bình các bộ não ${arg('nao')}` }) + '\n');
console.log(`Đã lưu ${ten}: ${k} bộ não, ${nao.soAn} nơ-ron ẩn.`);
