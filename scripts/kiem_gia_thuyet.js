// Kiểm chứng giả thuyết mẹo (YEU_CAU.md mục 5) bằng giải đấu: mỗi giả thuyết có 2 biến thể của máy mạnh nhất,
// một biến thể "làm theo mẹo nhiều hơn", một biến thể "làm theo mẹo ít hơn". Mỗi biến thể đấu bàn
// "1 biến thể + 3 máy gốc", xoay chỗ ngồi. Chênh cỏ mỗi ván của biến thể so với 300 cho biết mẹo lợi hay hại.
//
//   node scripts/kiem_gia_thuyet.js [--may v003] [--van 40000] [--seed 20261210] [--chi A1,B1]
//   node scripts/kiem_gia_thuyet.js --bao-cao          (chỉ viết lại báo cáo từ kết quả đã lưu)
//
// Kết quả lưu ở tri_thuc/thi_nghiem/gia_thuyet_<máy>.json (cộng dồn theo từng biến thể, mỗi lần chạy dùng seed khác),
// rồi cập nhật tri_thuc/gia_thuyet.json và viết tri_thuc/MEO_UU_TIEN.md.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NhomLuong } from './nhom_luong.js';
import { docMay } from './giai_dau.js';
import { ketQuaMay, banThu, gopGiaiDau, soLieuGiaiDauRong } from '../src/giai_dau.js';
import { NGUONG_NGANG } from '../src/phan_tich.js';
import { LUAT } from '../src/luat.config.js';

const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

/**
 * Thí nghiệm cho từng giả thuyết. nhieu / it: hàm đổi trọng số từ máy gốc.
 * Mỗi thí nghiệm ghi rõ "làm theo mẹo nhiều hơn" nghĩa là gì để người đọc hiểu.
 */
const cong = (k, d) => (w) => ({ ...w, [k]: +((w[k] || 0) + d).toFixed(4) });
const nhan = (k, h) => (w) => ({ ...w, [k]: +((w[k] || 0) * h).toFixed(4) });
const ghep = (...fs) => (w) => fs.reduce((x, f) => f(x), w);

export const THI_NGHIEM = [
  { ma: 'A1', cau: 'Có nên ưu tiên mở chuồng (đi con đang đứng ở ô ra quân để ra thêm quân)?', nhieu: ghep(cong('moChuongDichChuaRa', 3), cong('moChuongDichDaRa', 3)), it: ghep(cong('moChuongDichChuaRa', -3), cong('moChuongDichDaRa', -3)), moTaNhieu: 'ưu tiên mở chuồng', moTaIt: 'hạn chế mở chuồng', co: 'nhieu' },
  { ma: 'A2', phan: 'địch chưa có quân', cau: 'Khi địch chưa có quân trên sân: nên mở chuồng thêm quân hay chạy ngựa khác?', nhieu: cong('moChuongDichChuaRa', 3), it: cong('moChuongDichChuaRa', -3), moTaNhieu: 'mở chuồng khi địch chưa có quân', moTaIt: 'chạy ngựa khác khi địch chưa có quân', ghiChu: 'Đo cho mọi lúc mở chuồng khi địch chưa có quân, chưa tách riêng trường hợp mình đã có đúng 2 quân.' },
  { ma: 'A2', phan: 'địch đã có quân', cau: 'Khi địch đã có quân trên sân: nên mở chuồng thêm quân hay chạy ngựa khác?', nhieu: cong('moChuongDichDaRa', 3), it: cong('moChuongDichDaRa', -3), moTaNhieu: 'mở chuồng khi địch đã có quân', moTaIt: 'chạy ngựa khác khi địch đã có quân' },
  { ma: 'A3', phan: 'số nhỏ', cau: 'Mở chuồng bằng số nhỏ (đi 2–5 ô)?', nhieu: cong('moChuongSoNho', 3), it: cong('moChuongSoNho', -3), moTaNhieu: 'mở chuồng khi gieo số nhỏ', moTaIt: 'tránh mở chuồng khi gieo số nhỏ' },
  { ma: 'A3', phan: 'số vừa', cau: 'Mở chuồng bằng số vừa (đi 6–8 ô)?', nhieu: cong('moChuongSoVua', 3), it: cong('moChuongSoVua', -3), moTaNhieu: 'mở chuồng khi gieo số vừa', moTaIt: 'tránh mở chuồng khi gieo số vừa' },
  { ma: 'A3', phan: 'số lớn', cau: 'Mở chuồng bằng số lớn (đi 9–12 ô)?', nhieu: cong('moChuongSoLon', 3), it: cong('moChuongSoLon', -3), moTaNhieu: 'mở chuồng khi gieo số lớn', moTaIt: 'tránh mở chuồng khi gieo số lớn' },
  { ma: 'B1', cau: 'Nhiều quân thì đi theo bầy, hay chạy con đầu đàn?', nhieu: cong('diBay', 1.2), it: cong('dauDan', 0.15), moTaNhieu: 'đi theo bầy (giữ ngựa mình đi sau trong 12 ô)', moTaIt: 'chạy con đầu đàn cho xa' },
  { ma: 'C1', cau: 'Bị địch đứng sau trong tầm đá (ví dụ cách 6 ô): chạy ngay hay có lúc nên đứng?', nhieu: nhan('nguy', 2), it: nhan('nguy', 0.3), moTaNhieu: 'ưu tiên chạy khỏi tầm đá', moTaIt: 'ít để ý tầm đá, đứng lại', ghiChu: 'Đo chung cho mọi khoảng cách trong tầm đá, chưa tách riêng trường hợp cách đúng 6 ô.' },
  { ma: 'C2', cau: 'Ra nhiều quân (để chặn, lùa đá địch) hay ít quân?', nhieu: cong('raQuan', 3), it: cong('raQuan', -3), moTaNhieu: 'ưu tiên ra thêm quân', moTaIt: 'hạn chế ra quân', ghiChu: 'Đo việc ra nhiều hay ít quân nói chung; phần "lùa đá địch" chưa đo riêng.' },
  { ma: 'F1', cau: 'Ngựa già gieo ra số chỉ vào được nấc thấp (2, 3): vào luôn hay chờ?', nhieu: cong('nacThap', 3), it: cong('nacThap', -3), moTaNhieu: 'vào luôn nấc 2, 3', moTaIt: 'chờ, đi con khác' },
  { ma: 'F3', cau: 'Đang chờ Thầu: có nên giữ ngựa gần tâm chờ Thầu không?', nhieu: cong('choThau', 3), it: cong('choThau', -3), moTaNhieu: 'giữ ngựa gần tâm chờ Thầu, chưa vào nấc 4, 5', moTaIt: 'vào nấc 4, 5, bỏ Thầu', co: 'it', ghiChu: 'Đo chung cho mọi lúc chờ Thầu, chưa tách riêng lúc có địch sát sau.' },
  { ma: 'F4', cau: 'Có nên chấp nhận sập 1 để vào chuồng an toàn?', nhieu: cong('tranhSap1', -4), it: cong('tranhSap1', 4), moTaNhieu: 'dễ chấp nhận sập 1', moTaIt: 'tránh sập 1' },
  // Chiến thuật anh Hiền gửi ngày 02/12/2026 (thêm yếu tố mở rộng trong src/may_mo_rong.js).
  { ma: 'H1', cau: 'Ưu tiên chờ Thầu hay lên luôn nấc 4, 5 không chờ Thầu?', moRong: { nhieu: { vaoNacKhiChuaThau: 3 }, it: { vaoNacKhiChuaThau: -3 } }, moTaNhieu: 'lên luôn nấc 4, 5 không chờ Thầu', moTaIt: 'chờ Thầu, chưa vào nấc 4, 5' },
  { ma: 'H2', cau: 'Có đôi mà không bị buộc: nhích ngựa trong chuồng lên hay ra quân?', moRong: { nhieu: { nhichChuong: 3 }, it: { nhichChuong: -3 } }, moTaNhieu: 'ưu tiên nhích ngựa trong chuồng', moTaIt: 'ưu tiên ra quân hoặc đi con khác' },
  { ma: 'H3', cau: 'Né ngựa mình khỏi tầm dễ bị đá 5–8 ô hay kệ?', moRong: { nhieu: { nguyGiua: 8 }, it: { nguyGiua: -4 } }, moTaNhieu: 'né tầm 5–8 ô', moTaIt: 'kệ tầm 5–8 ô' },
  { ma: 'H4', cau: 'Có nên đi ngựa để canh tầm đá 6 (ngựa địch đứng đúng 6 ô phía trước)?', moRong: { nhieu: { canh6: 1.5 }, it: { canh6: -1.5 } }, moTaNhieu: 'canh tầm đá 6', moTaIt: 'tránh đứng canh tầm 6' },
  { ma: 'H5', cau: 'Có nên đứng ô 1, 2 ngay trước ô ra quân địch (chặn chuồng) khi địch còn nhiều quân chưa ra?', moRong: { nhieu: { chanSat: 2 }, it: { chanSat: -2 } }, moTaNhieu: 'đứng chặn sát ô ra quân địch', moTaIt: 'tránh đứng sát ô ra quân địch' },
  { ma: 'H6', cau: 'Ngựa địch sắp về chuồng mà mình đứng chắn trước: chặn tiếp hay chạy qua?', moRong: { nhieu: { chanDichGanChuong: 2 }, it: { chanDichGanChuong: -2 } }, moTaNhieu: 'đứng chặn ngựa địch sắp về', moTaIt: 'chạy qua, không chặn' },
  { ma: 'H7', cau: 'Đội địch đã có ngựa nấc 6: có nên lên sớm nấc 4 trở lên không?', moRong: { nhieu: { vaoNacKhiDichCo6: 3 }, it: { vaoNacKhiDichCo6: -3 } }, moTaNhieu: 'lên sớm nấc 4 trở lên khi địch đã có nấc 6', moTaIt: 'chưa lên, đi con khác' },
  { ma: 'G1', cau: 'Đứng ngay trước ô ra quân của địch (chặn chuồng địch) có lợi không?', nhieu: cong('chanChuong', 2), it: cong('chanChuong', -2), moTaNhieu: 'ưu tiên đứng chặn trước ô ra quân địch', moTaIt: 'tránh đứng trước ô ra quân địch', co: 'nhieu' },
];

/** Máy biến thể: đổi trọng số gốc (nhieu/it là hàm), hoặc thêm yếu tố mở rộng (moRong: { nhieu, it }). */
const ma0 = (w) => w;
// Giữ nguyên phần còn lại của máy gốc (yếu tố mở rộng, bộ não của máy ghép). Yếu tố mở rộng của thí nghiệm được CỘNG
// vào trọng số mở rộng sẵn có của máy gốc (máy gốc v003, v004 chưa có nên như đặt thẳng).
function bienThe(t, huong, may) {
  const m = { ...may, ten: `${t.ma}_${huong}`, trongSo: (t[huong] || ma0)(may.trongSo) };
  if (t.moRong) {
    const moRong = { ...(may.moRong || {}) };
    for (const [k, v] of Object.entries(t.moRong[huong])) moRong[k] = +((moRong[k] || 0) + v).toFixed(4);
    m.moRong = moRong;
  }
  return m;
}

const khoaTN = (t) => t.ma + (t.phan ? ' / ' + t.phan : '');

const arg = (ten, md) => {
  const i = process.argv.indexOf('--' + ten);
  return i > 0 ? process.argv[i + 1] : md;
};
const tenMay = arg('may', 'v003');
const fileKq = path.join(GOC, 'tri_thuc', 'thi_nghiem', `gia_thuyet_${tenMay}.json`);
const daLuu = fs.existsSync(fileKq) ? JSON.parse(fs.readFileSync(fileKq, 'utf8')) : { may: tenMay, phienBanLuat: LUAT.phienBan, ketQua: {}, lanChay: [] };
if (daLuu.phienBanLuat !== LUAT.phienBan) throw new Error('Kết quả đã lưu thuộc luật khác, cần chuyển sang file lỗi thời trước');

if (process.argv.includes('--dau-lai')) {
  // KĐ4-02: biến thể làm nên kết luận phải được đo lại bằng xúc xắc mới rồi mới ghi là đã kết luận.
  const soVan = +arg('van', 40000);
  const seed = +arg('seed', 20261299) >>> 0;
  const may = docMay(tenMay);
  const ban = [];
  for (const t of THI_NGHIEM) {
    const m = daLuu.ketQua[khoaTN(t)];
    if (!m?.nhieu || !m?.it) continue;
    const kl = ketLuan(ketQuaMay(m.nhieu.soLieu, 0), ketQuaMay(m.it.soLieu, 0));
    for (const huong of bienTheQuyetDinh(kl.huong)) {
      if (m[huong].dauLai?.seeds?.includes(seed)) continue;
      ban.push({ t, huong, ban: banThu(bienThe(t, huong, may), may), seed, soVan });
    }
  }
  const nhom = new NhomLuong();
  const batDau = Date.now();
  const kq = await nhom.dauNhieu(ban);
  nhom.dong();
  ban.forEach((b, i) => {
    const muc = daLuu.ketQua[khoaTN(b.t)][b.huong];
    muc.dauLai = muc.dauLai || { soLieu: soLieuGiaiDauRong(), seeds: [] };
    gopGiaiDau(muc.dauLai.soLieu, kq[i]);
    muc.dauLai.seeds.push(seed);
  });
  daLuu.lanChay.push({ ngay: new Date().toISOString(), seed, soVan, chi: 'đấu lại biến thể quyết định', giay: Math.round((Date.now() - batDau) / 1000) });
  fs.writeFileSync(fileKq, JSON.stringify(daLuu, null, 1) + '\n');
  console.log(`Đã đấu lại ${ban.length} biến thể × ${soVan} ván trong ${((Date.now() - batDau) / 1000).toFixed(0)} giây.`);
} else if (!process.argv.includes('--bao-cao')) {
  const soVan = +arg('van', 40000);
  const seed = +arg('seed', 20261210) >>> 0;
  const chi = arg('chi', null)?.split(',');
  const may = docMay(tenMay);
  const ds = THI_NGHIEM.filter((t) => !chi || chi.includes(t.ma));
  const ban = [];
  for (const t of ds) {
    for (const huong of ['nhieu', 'it']) ban.push({ t, huong, ban: banThu(bienThe(t, huong, may), may), seed, soVan });
  }
  const nhom = new NhomLuong();
  const batDau = Date.now();
  const kq = await nhom.dauNhieu(ban);
  nhom.dong();
  ban.forEach((b, i) => {
    const k = khoaTN(b.t);
    const muc = (daLuu.ketQua[k] = daLuu.ketQua[k] || {});
    const cu = muc[b.huong] || { soLieu: soLieuGiaiDauRong(), seeds: [] };
    if (cu.seeds.includes(seed)) throw new Error(`Seed ${seed} đã dùng cho ${k} ${b.huong}, hãy dùng seed khác để cộng dồn`);
    gopGiaiDau(cu.soLieu, kq[i]);
    cu.seeds.push(seed);
    cu.trongSo = b.ban[0].trongSo;
    muc[b.huong] = cu;
  });
  daLuu.lanChay.push({ ngay: new Date().toISOString(), seed, soVan, chi: chi || 'tất cả', giay: Math.round((Date.now() - batDau) / 1000) });
  fs.mkdirSync(path.dirname(fileKq), { recursive: true });
  fs.writeFileSync(fileKq, JSON.stringify(daLuu, null, 1) + '\n');
  console.log(`Đã chạy ${ban.length} biến thể × ${soVan} ván trong ${((Date.now() - batDau) / 1000).toFixed(0)} giây.`);
}

// ------------------------------------------------------------------ kết luận và báo cáo

const so = (x, c = 1) => x.toLocaleString('vi-VN', { minimumFractionDigits: c, maximumFractionDigits: c });
const dau = (x) => (x >= 0 ? '+' : '−') + so(Math.abs(x));

/** Kết luận một giả thuyết từ hai biến thể. Chênh dưới 0,5 cỏ hoặc trong sai số thì coi là không khác. */
export function ketLuan(n, it) {
  const ro = (x) => Math.abs(x.chenh) >= NGUONG_NGANG && Math.abs(x.chenh) > x.saiSo;
  const loi = (x) => ro(x) && x.chenh > 0;
  const hai = (x) => ro(x) && x.chenh < 0;
  if (loi(n) && !loi(it)) return { huong: 'nhieu' };
  if (loi(it) && !loi(n)) return { huong: 'it' };
  if (hai(n) && hai(it)) return { huong: 'vua' };
  if (hai(n)) return { huong: 'khong_nhieu' };
  if (hai(it)) return { huong: 'khong_it' };
  return { huong: 'khong_ro' };
}

/** Biến thể làm nên kết luận (dùng để lấy độ tin cậy và để đo lại). */
function bienTheQuyetDinh(huong) {
  return { nhieu: ['nhieu'], it: ['it'], vua: ['nhieu', 'it'], khong_nhieu: ['nhieu'], khong_it: ['it'], khong_ro: [] }[huong];
}

/** Độ tin cậy, tính từ chính biến thể làm nên kết luận (KĐ4-01). */
function doTinCay(x) {
  const ds = bienTheQuyetDinh(x.huong).map((h) => x[h === 'nhieu' ? 'n' : 'it']);
  if (!ds.length) return 'chưa đủ để kết luận';
  const z = Math.min(...ds.map((y) => Math.abs(y.chenh) / y.saiSo));
  return z >= 2 ? 'chắc chắn' : z >= 1 ? 'khá chắc' : 'chưa đủ để kết luận';
}

const ketQuaTN = THI_NGHIEM.filter((t) => daLuu.ketQua[khoaTN(t)]?.nhieu && daLuu.ketQua[khoaTN(t)]?.it).map((t) => {
  const m = daLuu.ketQua[khoaTN(t)];
  const n = ketQuaMay(m.nhieu.soLieu, 0), it = ketQuaMay(m.it.soLieu, 0);
  const { huong } = ketLuan(n, it);
  // Kết luận chỉ được giữ khi biến thể quyết định đã được đo lại bằng xúc xắc mới, vẫn cùng chiều và rõ ràng (KĐ4-02).
  const lai = {};
  let daDoLai = true, khop = true;
  for (const h of bienTheQuyetDinh(huong)) {
    const d = m[h].dauLai;
    if (!d) { daDoLai = false; continue; }
    const r = ketQuaMay(d.soLieu, 0);
    lai[h] = r;
    const goc = h === 'nhieu' ? n : it;
    if (Math.sign(r.chenh) !== Math.sign(goc.chenh) || Math.abs(r.chenh) < r.saiSo) khop = false;
  }
  return { t, n, it, huong: daDoLai && khop ? huong : 'khong_ro', huongBanDau: huong, daDoLai, khop, lai };
});

/** Câu trả lời thẳng vào câu hỏi (không kèm số). */
function traLoi({ t, huong, huongBanDau, daDoLai }) {
  if (huong === 'khong_ro' && huongBanDau !== 'khong_ro') {
    const nen = huongBanDau === 'nhieu' || huongBanDau === 'khong_it' ? t.moTaNhieu : huongBanDau === 'vua' ? 'giữ mức vừa phải' : t.moTaIt;
    return !daDoLai ? `Có dấu hiệu nên ${nen}, đang chờ đo lại để chắc.` : 'Đo lại bằng xúc xắc mới thì không còn thấy khác biệt rõ, nên chưa kết luận.';
  }
  switch (huong) {
    case 'nhieu': return `Nên ${t.moTaNhieu}.`;
    case 'it': return `Nên ${t.moTaIt}.`;
    case 'vua': return `Giữ mức vừa phải như máy mạnh nhất đang chơi: ${t.moTaNhieu} hơn hay ${t.moTaIt} hơn đều thiệt.`;
    case 'khong_nhieu': return `Không nên ${t.moTaNhieu} hơn mức máy mạnh nhất đang chơi.`;
    case 'khong_it': return `Không nên ${t.moTaIt}: làm vậy thì thiệt.`;
    default: return `Chưa thấy khác biệt đáng kể (dưới ${so(NGUONG_NGANG)} cỏ mỗi ván hoặc trong mức nhiễu).`;
  }
}

/** Trạng thái của chính câu hỏi trong gia_thuyet.json (KĐ4-01). */
function trangThaiCauHoi(x) {
  if (x.huong === 'khong_ro') return 'dang_kiem';
  if (x.huong === 'vua') return 'phu_thuoc_tinh_huong';
  if (!x.t.co) return 'xac_nhan'; // câu hỏi chọn cách: đã có câu trả lời (xem trường traLoi)
  const ungHoCo = x.t.co === 'nhieu' ? ['nhieu', 'khong_it'] : ['it', 'khong_nhieu'];
  return ungHoCo.includes(x.huong) ? 'xac_nhan' : 'bac_bo';
}

const soLieuCau = (x) =>
  `${x.t.moTaNhieu}: ${dau(x.n.chenh)} cỏ mỗi ván; ${x.t.moTaIt}: ${dau(x.it.chenh)} cỏ mỗi ván` +
  (Object.keys(x.lai).length ? `; đo lại bằng xúc xắc mới: ${Object.entries(x.lai).map(([h, r]) => `${h === 'nhieu' ? x.t.moTaNhieu : x.t.moTaIt} ${dau(r.chenh)}`).join(', ')}` : '');

const ngay = new Date().toISOString().slice(0, 10);
const tongVan = ketQuaTN.reduce((a, x) => a + x.n.soVan + x.it.soVan + Object.values(x.lai).reduce((b, r) => b + r.soVan, 0), 0);

const fileGT = path.join(GOC, 'tri_thuc', 'gia_thuyet.json');
const gt = JSON.parse(fs.readFileSync(fileGT, 'utf8'));
const nhomTheoMa = {};
for (const x of ketQuaTN) (nhomTheoMa[x.t.ma] = nhomTheoMa[x.t.ma] || []).push(x);

const hoaDau = (c) => c[0].toUpperCase() + c.slice(1);
const thuongDau = (c) => c[0].toLowerCase() + c.slice(1);

/** Câu trả lời cho cả câu hỏi (gộp các phần). A3 hỏi chọn số nhỏ, vừa hay lớn: so ba cách với nhau. */
function traLoiNhom(ma, ds) {
  if (ma === 'A3') {
    const tot = ds.slice().sort((a, b) => b.n.chenh - a.n.chenh)[0];
    const dsMo = ds.map((x) => `${x.t.phan} ${dau(x.n.chenh)}`).join(', ');
    return ds.every((x) => x.huong === 'khong_nhieu' || x.huong === 'it')
      ? `Không nên chủ động mở chuồng với cú gieo nào hơn cách máy mạnh nhất đang chơi (${dsMo} cỏ mỗi ván). Nếu phải chọn thì ${tot.t.phan} ít thiệt nhất.`
      : `So ba cách mở chuồng: ${dsMo} cỏ mỗi ván. ` + ds.map((x) => `${hoaDau(x.t.phan)}: ${thuongDau(traLoi(x))}`).join(' ');
  }
  if (ds.length === 1) return traLoi(ds[0]);
  return ds.map((x) => `${hoaDau(x.t.phan)}: ${thuongDau(traLoi(x))}`).join(' ');
}

for (const g of gt.giaThuyet) {
  const ds = nhomTheoMa[g.ma];
  if (!ds) continue;
  const cac = [...new Set(ds.map(trangThaiCauHoi))];
  const trangThaiMoi = cac.length === 1 ? cac[0] : 'phu_thuoc_tinh_huong'; // các phần kết luận khác nhau: tuỳ tình huống
  const bc = {
    ngay,
    loai: 'giải đấu biến thể máy',
    may: tenMay,
    phienBanLuat: LUAT.phienBan,
    script: 'scripts/kiem_gia_thuyet.js',
    ketQua: ds.map((x) => ({
      phan: x.t.phan || null,
      traLoi: traLoi(x),
      doTinCay: doTinCay(x),
      nhieu: { moTa: x.t.moTaNhieu, chenh: +x.n.chenh.toFixed(3), saiSo: +x.n.saiSo.toFixed(3), soVan: x.n.soVan, ...(x.lai.nhieu ? { doLai: { chenh: +x.lai.nhieu.chenh.toFixed(3), saiSo: +x.lai.nhieu.saiSo.toFixed(3), soVan: x.lai.nhieu.soVan } } : {}) },
      it: { moTa: x.t.moTaIt, chenh: +x.it.chenh.toFixed(3), saiSo: +x.it.saiSo.toFixed(3), soVan: x.it.soVan, ...(x.lai.it ? { doLai: { chenh: +x.lai.it.chenh.toFixed(3), saiSo: +x.lai.it.saiSo.toFixed(3), soVan: x.lai.it.soVan } } : {}) },
    })),
  };
  g.traLoi = traLoiNhom(g.ma, ds);
  g.bangChung = (g.bangChung || []).filter((b) => !(b.loai === 'giải đấu biến thể máy' && b.may === tenMay));
  g.bangChung.push(bc);
  if (g.trangThai !== trangThaiMoi) {
    g.lichSu = g.lichSu || [];
    g.lichSu.push({ ngay, tu: g.trangThai, den: trangThaiMoi, lyDo: `Giải đấu biến thể máy ${tenMay}. Trạng thái tính theo chính câu hỏi (KĐ4-01); kết luận chỉ giữ khi đo lại bằng xúc xắc mới vẫn đúng (KĐ4-02).` });
    g.trangThai = trangThaiMoi;
  }
}
const mot = (g) => '    { ' + JSON.stringify(g, null, 0).slice(1, -1).replace(/","/g, '", "').replace(/":/g, '": ') + ' }';
fs.writeFileSync(fileGT, ['{', '  "ghiChu": ' + JSON.stringify(gt.ghiChu) + ',', '  "giaThuyet": [', gt.giaThuyet.map(mot).join(',\n'), '  ]', '}'].join('\n') + '\n');

// Báo cáo cho mục "Mẹo ưu tiên" trong game. Giữ con số sai số ± như cách ghi cũ (anh Hiền chốt 02/12/2026).
const dong = [];
dong.push('# Mẹo ưu tiên', '');
dong.push(`Cập nhật ${ngay}. Luật ${LUAT.phienBan}. Máy dùng để kiểm: **${tenMay}** (máy mạnh nhất hiện tại). Tổng cộng ${tongVan.toLocaleString('vi-VN')} ván.`, '');
dong.push('**Cách đọc.** Mỗi mẹo được kiểm bằng cách cho máy mạnh nhất chơi theo mẹo nhiều hơn, hoặc ít hơn, rồi đấu với 3 máy chơi bình thường hàng vạn ván. Con số là số cỏ trung bình mỗi ván mà cách chơi đó được thêm (+) hay mất (−) so với chơi bình thường. Chênh dưới 0,5 cỏ thì coi như không khác. Kết luận nào cũng được đo lại bằng xúc xắc mới rồi mới ghi.', '');
dong.push('**Phạm vi.** Mỗi thí nghiệm đo trên cả ván, gộp mọi tình huống có liên quan. Câu hỏi gắn với một tình huống rất cụ thể (ví dụ địch cách đúng 6 ô) thì nên kiểm thêm bằng phân tích thế cờ cụ thể ("Sắp thế cờ" rồi "Phân tích").', '');
dong.push('**Độ tin cậy** tính từ chính cách chơi làm nên kết luận: chắc chắn, khá chắc, hoặc chưa đủ để kết luận. Kết luận phụ thuộc máy đang dùng; khi có máy mạnh hơn sẽ kiểm lại và ghi thay đổi vào nhật ký.', '');
dong.push('**Mẹo tạm thời.** Đây là mẹo rút ra từ máy và số ván hiện có, không phải nguyên tắc cố định. Khi rèn máy rút ra bài học mới, mẹo sẽ được kiểm lại, cập nhật, và báo anh Hiền.', '');
const doLon = (ds) => Math.max(...ds.map((x) => Math.max(Math.abs(x.n.chenh), Math.abs(x.it.chenh))));
const xepHang = Object.values(nhomTheoMa).sort((a, b) => doLon(b) - doLon(a));
dong.push('## Các mẹo đã kiểm (xếp theo mức ảnh hưởng tới cỏ)', '');
for (const ds of xepHang) {
  const g = gt.giaThuyet.find((y) => y.ma === ds[0].t.ma);
  dong.push(`### ${g.ma}. ${g.noiDung}`, '');
  dong.push(`**Trả lời:** ${g.traLoi}`, '');
  for (const x of ds) dong.push(`- ${x.t.phan ? `*${hoaDau(x.t.phan)}:* ` : ''}${traLoi(x)} (${soLieuCau(x)}.) Độ tin cậy: ${doTinCay(x)}; ${x.n.soVan.toLocaleString('vi-VN')} ván mỗi cách chơi, sai số khoảng ±${so(Math.max(x.n.saiSo, x.it.saiSo))} cỏ.${x.t.ghiChu ? ' Lưu ý: ' + x.t.ghiChu : ''}`);
  dong.push('');
}
const chuaKiem = gt.giaThuyet.filter((g) => !nhomTheoMa[g.ma]);
if (chuaKiem.length) {
  dong.push('## Chưa kiểm bằng giải đấu', '');
  dong.push('Các mẹo này phụ thuộc vị trí cụ thể từng ngựa, cần kiểm bằng phân tích từng thế cờ (dùng "Sắp thế cờ" rồi "Phân tích"). Sẽ làm khi có các thế cờ mẫu của anh Hiền.', '');
  for (const g of chuaKiem) dong.push(`- ${g.ma}. ${g.noiDung}${g.bangChung?.length ? ' (đã có ' + g.bangChung.length + ' thế cờ phân tích)' : ''}`);
  dong.push('');
}
fs.writeFileSync(path.join(GOC, 'tri_thuc', 'MEO_UU_TIEN.md'), dong.join('\n'));
console.log(`Đã cập nhật gia_thuyet.json và MEO_UU_TIEN.md (${ketQuaTN.length} thí nghiệm).`);
for (const ds of Object.values(nhomTheoMa)) console.log(`  ${ds[0].t.ma}: ${gt.giaThuyet.find((y) => y.ma === ds[0].t.ma).trangThai} | ${traLoiNhom(ds[0].t.ma, ds)}`);
