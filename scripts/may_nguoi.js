// Dựng máy mô phỏng người thật từ các ván anh Hiền tự chơi.
//
//   1. Trong game, vào "Ván đã lưu", bấm "Xuất toàn bộ dữ liệu ra file", chép file vào tri_thuc/van_nguoi_choi/.
//   2. node scripts/may_nguoi.js [--ten nguoi_v001] [--toi-thieu 200]
//
// Script đọc mọi file .json trong tri_thuc/van_nguoi_choi/ (file xuất từ game, hoặc từng bản ghi ván), lấy các nước
// người chơi đã chọn, học trọng số, rồi so: máy mạnh nhất và máy mô phỏng người trùng với nước của người bao nhiêu %.
// Đủ dữ kiện (mặc định 200 lần chọn) thì lưu máy vào tri_thuc/may_choi/<ten>.json.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { layDuKien, hocTrongSo, tiLeTrung } from '../src/may_nguoi.js';
import { phatLaiBanGhi } from '../web/dieu_khien.js';
import { docMay, THU_MUC_MAY } from './giai_dau.js';
import { LUAT } from '../src/luat.config.js';

const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const THU_MUC = path.join(GOC, 'tri_thuc', 'van_nguoi_choi');
const arg = (ten, md) => {
  const i = process.argv.indexOf('--' + ten);
  return i > 0 ? process.argv[i + 1] : md;
};
const ten = arg('ten', 'nguoi_v001');
const toiThieu = +arg('toi-thieu', 200);
const mayManh = arg('so-voi', 'v003');

const banGhi = [];
const daCo = new Set();
for (const f of fs.existsSync(THU_MUC) ? fs.readdirSync(THU_MUC) : []) {
  if (!f.endsWith('.json')) continue;
  const j = JSON.parse(fs.readFileSync(path.join(THU_MUC, f), 'utf8'));
  const ds = Array.isArray(j.van) ? j.van : j.buoc ? [j] : [];
  for (const v of ds) {
    const k = v.id || JSON.stringify(v.buoc).slice(0, 200);
    if (daCo.has(k)) continue; // cùng một ván có thể nằm trong nhiều file xuất
    daCo.add(k);
    banGhi.push(v);
  }
}
const duKien = layDuKien(banGhi, phatLaiBanGhi);
console.log(`${banGhi.length} ván, ${duKien.length} lần người chơi phải chọn (luật ${LUAT.phienBan}).`);
if (!duKien.length) {
  console.log('Chưa có dữ liệu. Anh chơi vài ván ở vị trí "Người", xuất dữ liệu rồi chép file vào tri_thuc/van_nguoi_choi/.');
  process.exit(0);
}
const may = docMay(mayManh);
console.log(`Máy ${mayManh} chọn trùng nước của người: ${(tiLeTrung(duKien, may.trongSo) * 100).toFixed(1)}%`);
const hoc = hocTrongSo(duKien);
console.log(`Máy mô phỏng người (học từ dữ liệu) chọn trùng: ${(hoc.trungKhop * 100).toFixed(1)}%`);
if (duKien.length < toiThieu) {
  console.log(`Chưa lưu máy: mới có ${duKien.length} lần chọn, cần ít nhất ${toiThieu}.`);
} else {
  const ra = {
    ten,
    ngay: new Date().toISOString().slice(0, 10),
    phienBanLuat: LUAT.phienBan,
    moTa: `Máy mô phỏng cách chơi của anh Hiền, học từ ${banGhi.length} ván (${duKien.length} lần chọn).`,
    trongSo: hoc.trongSo,
    trungKhopVoiNguoi: +hoc.trungKhop.toFixed(4),
    soVoi: { may: mayManh, trungKhop: +tiLeTrung(duKien, may.trongSo).toFixed(4) },
    nguon: { script: 'scripts/may_nguoi.js', soVan: banGhi.length, soDuKien: duKien.length },
  };
  fs.writeFileSync(path.join(THU_MUC_MAY, ten + '.json'), JSON.stringify(ra, null, 2) + '\n');
  console.log('Đã lưu', path.join(THU_MUC_MAY, ten + '.json'));
}
