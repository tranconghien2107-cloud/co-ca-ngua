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
  { ma: 'A1', cau: 'Có nên ưu tiên mở chuồng (đi con đang đứng ở ô ra quân để ra thêm quân)?', nhieu: ghep(cong('moChuongDichChuaRa', 3), cong('moChuongDichDaRa', 3)), it: ghep(cong('moChuongDichChuaRa', -3), cong('moChuongDichDaRa', -3)), moTaNhieu: 'ưu tiên mở chuồng', moTaIt: 'hạn chế mở chuồng' },
  { ma: 'A2', phan: 'địch chưa có quân', cau: 'Khi địch chưa có quân trên sân: nên mở chuồng thêm quân hay chạy ngựa khác?', nhieu: cong('moChuongDichChuaRa', 3), it: cong('moChuongDichChuaRa', -3), moTaNhieu: 'mở chuồng khi địch chưa có quân', moTaIt: 'chạy ngựa khác khi địch chưa có quân', ghiChu: 'Đo cho mọi lúc mở chuồng khi địch chưa có quân, chưa tách riêng trường hợp mình đã có đúng 2 quân.' },
  { ma: 'A2', phan: 'địch đã có quân', cau: 'Khi địch đã có quân trên sân: nên mở chuồng thêm quân hay chạy ngựa khác?', nhieu: cong('moChuongDichDaRa', 3), it: cong('moChuongDichDaRa', -3), moTaNhieu: 'mở chuồng khi địch đã có quân', moTaIt: 'chạy ngựa khác khi địch đã có quân' },
  { ma: 'A3', phan: 'số nhỏ', cau: 'Mở chuồng bằng số nhỏ (đi 2–5 ô)?', nhieu: cong('moChuongSoNho', 3), it: cong('moChuongSoNho', -3), moTaNhieu: 'mở chuồng khi gieo số nhỏ', moTaIt: 'tránh mở chuồng khi gieo số nhỏ' },
  { ma: 'A3', phan: 'số vừa', cau: 'Mở chuồng bằng số vừa (đi 6–8 ô)?', nhieu: cong('moChuongSoVua', 3), it: cong('moChuongSoVua', -3), moTaNhieu: 'mở chuồng khi gieo số vừa', moTaIt: 'tránh mở chuồng khi gieo số vừa' },
  { ma: 'A3', phan: 'số lớn', cau: 'Mở chuồng bằng số lớn (đi 9–12 ô)?', nhieu: cong('moChuongSoLon', 3), it: cong('moChuongSoLon', -3), moTaNhieu: 'mở chuồng khi gieo số lớn', moTaIt: 'tránh mở chuồng khi gieo số lớn' },
  { ma: 'B1', cau: 'Nhiều quân thì đi theo bầy, hay chạy con đầu đàn?', nhieu: cong('diBay', 1.2), it: cong('dauDan', 0.15), moTaNhieu: 'đi theo bầy (giữ ngựa mình đi sau trong 12 ô)', moTaIt: 'chạy con đầu đàn cho xa' },
  { ma: 'C1', cau: 'Bị địch đứng sau trong tầm đá (ví dụ cách 6 ô): chạy ngay hay có lúc nên đứng?', nhieu: nhan('nguy', 2), it: nhan('nguy', 0.3), moTaNhieu: 'ưu tiên chạy khỏi tầm đá', moTaIt: 'ít để ý tầm đá, đứng lại', ghiChu: 'Đo chung cho mọi khoảng cách trong tầm đá, chưa tách riêng trường hợp cách đúng 6 ô.' },
  { ma: 'C2', cau: 'Ra nhiều quân (để chặn, lùa đá địch) hay ít quân?', nhieu: cong('raQuan', 3), it: cong('raQuan', -3), moTaNhieu: 'ưu tiên ra thêm quân', moTaIt: 'hạn chế ra quân', ghiChu: 'Đo việc ra nhiều hay ít quân nói chung; phần "lùa đá địch" chưa đo riêng.' },
  { ma: 'F1', cau: 'Ngựa già gieo ra số chỉ vào được nấc thấp (2, 3): vào luôn hay chờ?', nhieu: cong('nacThap', 3), it: cong('nacThap', -3), moTaNhieu: 'vào luôn nấc 2, 3', moTaIt: 'chờ, đi con khác' },
  { ma: 'F3', cau: 'Đang chờ Thầu: có nên giữ ngựa gần tâm chờ Thầu không?', nhieu: cong('choThau', 3), it: cong('choThau', -3), moTaNhieu: 'giữ ngựa gần tâm chờ Thầu', moTaIt: 'không chờ Thầu', ghiChu: 'Đo chung cho mọi lúc chờ Thầu, chưa tách riêng lúc có địch sát sau.' },
  { ma: 'F4', cau: 'Có nên chấp nhận sập 1 để vào chuồng an toàn?', nhieu: cong('tranhSap1', -4), it: cong('tranhSap1', 4), moTaNhieu: 'dễ chấp nhận sập 1', moTaIt: 'tránh sập 1' },
  { ma: 'G1', cau: 'Đứng ngay trước ô ra quân của địch (chặn chuồng địch) có lợi không?', nhieu: cong('chanChuong', 2), it: cong('chanChuong', -2), moTaNhieu: 'ưu tiên đứng chặn trước ô ra quân địch', moTaIt: 'tránh đứng trước ô ra quân địch' },
];

const khoaTN = (t) => t.ma + (t.phan ? ' / ' + t.phan : '');

const arg = (ten, md) => {
  const i = process.argv.indexOf('--' + ten);
  return i > 0 ? process.argv[i + 1] : md;
};
const tenMay = arg('may', 'v003');
const fileKq = path.join(GOC, 'tri_thuc', 'thi_nghiem', `gia_thuyet_${tenMay}.json`);
const daLuu = fs.existsSync(fileKq) ? JSON.parse(fs.readFileSync(fileKq, 'utf8')) : { may: tenMay, phienBanLuat: LUAT.phienBan, ketQua: {}, lanChay: [] };
if (daLuu.phienBanLuat !== LUAT.phienBan) throw new Error('Kết quả đã lưu thuộc luật khác, cần chuyển sang file lỗi thời trước');

if (!process.argv.includes('--bao-cao')) {
  const soVan = +arg('van', 40000);
  const seed = +arg('seed', 20261210) >>> 0;
  const chi = arg('chi', null)?.split(',');
  const may = docMay(tenMay);
  const ds = THI_NGHIEM.filter((t) => !chi || chi.includes(t.ma));
  const ban = [];
  for (const t of ds) {
    for (const huong of ['nhieu', 'it']) ban.push({ t, huong, ban: banThu({ ten: `${t.ma}_${huong}`, trongSo: t[huong](may.trongSo) }, may), seed, soVan });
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
  if (loi(n) && !loi(it)) return { trangThai: 'xac_nhan', huong: 'nhieu' };
  if (loi(it) && !loi(n)) return { trangThai: 'bac_bo', huong: 'it' };
  if (hai(n) && hai(it)) return { trangThai: 'phu_thuoc_tinh_huong', huong: 'vua' };
  if (hai(n)) return { trangThai: 'bac_bo', huong: 'khong_nhieu' };
  if (hai(it)) return { trangThai: 'xac_nhan', huong: 'khong_it' };
  return { trangThai: 'dang_kiem', huong: 'khong_ro' };
}

const ketQuaTN = THI_NGHIEM.filter((t) => daLuu.ketQua[khoaTN(t)]?.nhieu && daLuu.ketQua[khoaTN(t)]?.it).map((t) => {
  const m = daLuu.ketQua[khoaTN(t)];
  const n = ketQuaMay(m.nhieu.soLieu, 0), it = ketQuaMay(m.it.soLieu, 0);
  return { t, n, it, ...ketLuan(n, it) };
});

function cauKetLuan({ t, n, it, huong }) {
  const vs = `(${t.moTaNhieu}: ${dau(n.chenh)} cỏ mỗi ván; ${t.moTaIt}: ${dau(it.chenh)} cỏ mỗi ván)`;
  switch (huong) {
    case 'nhieu': return `Nên ${t.moTaNhieu}. ${vs}`;
    case 'it': return `Nên ${t.moTaIt}. ${vs}`;
    case 'vua': return `Giữ mức vừa phải như máy hiện tại: làm quá nhiều hay quá ít đều thiệt. ${vs}`;
    case 'khong_nhieu': return `Không nên ${t.moTaNhieu} hơn mức máy hiện tại. ${vs}`;
    case 'khong_it': return `Không nên ${t.moTaIt}: làm vậy thì thiệt. ${vs}`;
    default: return `Chưa thấy khác biệt đáng kể (dưới ${so(NGUONG_NGANG)} cỏ mỗi ván hoặc trong mức nhiễu). ${vs}`;
  }
}

const ngay = new Date().toISOString().slice(0, 10);
const tongVan = ketQuaTN.reduce((a, x) => a + x.n.soVan + x.it.soVan, 0);

// Cập nhật gia_thuyet.json: gộp kết luận theo mã (A2, A3 có nhiều phần).
const fileGT = path.join(GOC, 'tri_thuc', 'gia_thuyet.json');
const gt = JSON.parse(fs.readFileSync(fileGT, 'utf8'));
for (const g of gt.giaThuyet) {
  const ds = ketQuaTN.filter((x) => x.t.ma === g.ma);
  if (!ds.length) continue;
  const trangThaiMoi = ds.length === 1 ? ds[0].trangThai : ds.every((x) => x.trangThai === ds[0].trangThai) ? ds[0].trangThai : 'phu_thuoc_tinh_huong';
  const bc = {
    ngay,
    loai: 'giải đấu biến thể máy',
    may: tenMay,
    phienBanLuat: LUAT.phienBan,
    script: 'scripts/kiem_gia_thuyet.js',
    ketQua: ds.map((x) => ({ phan: x.t.phan || null, ketLuan: cauKetLuan(x), nhieu: { chenh: +x.n.chenh.toFixed(3), saiSo: +x.n.saiSo.toFixed(3), soVan: x.n.soVan }, it: { chenh: +x.it.chenh.toFixed(3), saiSo: +x.it.saiSo.toFixed(3), soVan: x.it.soVan } })),
  };
  g.bangChung = (g.bangChung || []).filter((b) => !(b.loai === 'giải đấu biến thể máy' && b.may === tenMay));
  g.bangChung.push(bc);
  if (g.trangThai !== trangThaiMoi) {
    g.lichSu = g.lichSu || [];
    g.lichSu.push({ ngay, tu: g.trangThai, den: trangThaiMoi, lyDo: `Giải đấu biến thể máy ${tenMay}, ${ds.reduce((a, x) => a + x.n.soVan + x.it.soVan, 0)} ván.` });
    g.trangThai = trangThaiMoi;
  }
}
const mot = (g) => '    { ' + JSON.stringify(g, null, 0).slice(1, -1).replace(/","/g, '", "').replace(/":/g, '": ') + ' }';
fs.writeFileSync(fileGT, ['{', '  "ghiChu": ' + JSON.stringify(gt.ghiChu) + ',', '  "giaThuyet": [', gt.giaThuyet.map(mot).join(',\n'), '  ]', '}'].join('\n') + '\n');

// Báo cáo tiếng Việt cho mục "Mẹo ưu tiên" trong game.
const tenTT = { xac_nhan: 'Nên làm', bac_bo: 'Không nên', phu_thuoc_tinh_huong: 'Tuỳ tình huống', dang_kiem: 'Chưa rõ', chua_kiem: 'Chưa kiểm' };
const dong = [];
dong.push('# Mẹo ưu tiên', '');
dong.push(`Cập nhật ${ngay}. Luật ${LUAT.phienBan}. Máy dùng để kiểm: **${tenMay}** (máy mạnh nhất hiện tại). Tổng cộng ${tongVan.toLocaleString('vi-VN')} ván.`, '');
dong.push('**Cách đọc.** Mỗi mẹo được kiểm bằng cách cho máy mạnh nhất chơi theo mẹo nhiều hơn, hoặc ít hơn, rồi đấu với 3 máy chơi bình thường hàng vạn ván. Con số là số cỏ trung bình mỗi ván mà cách chơi đó được thêm (+) hay mất (−) so với chơi bình thường. Ví dụ "+2,0" nghĩa là trung bình mỗi ván được thêm 2 cỏ. Chênh dưới 0,5 cỏ thì coi như không khác.', '');
dong.push('**Phạm vi.** Mỗi thí nghiệm đo trên cả ván, gộp mọi tình huống có liên quan. Câu hỏi gắn với một tình huống rất cụ thể (ví dụ địch cách đúng 6 ô) thì nên kiểm thêm bằng phân tích thế cờ cụ thể ("Sắp thế cờ" rồi "Phân tích").', '');
dong.push('**Độ tin cậy.** "Chắc chắn" là khi chênh lớn gấp đôi mức nhiễu của mô phỏng; "khá chắc" là chênh vượt mức nhiễu; còn lại là chưa đủ để kết luận. Kết luận phụ thuộc máy đang dùng; khi có máy mạnh hơn sẽ kiểm lại và ghi thay đổi vào nhật ký.', '');
const doTinCay = (x) => {
  const m = Math.max(Math.abs(x.n.chenh) / x.n.saiSo, Math.abs(x.it.chenh) / x.it.saiSo);
  return m >= 2 ? 'chắc chắn' : m >= 1 ? 'khá chắc' : 'chưa đủ để kết luận';
};
const nhomTheoMa = {};
for (const x of ketQuaTN) (nhomTheoMa[x.t.ma] = nhomTheoMa[x.t.ma] || []).push(x);
const xepHang = Object.values(nhomTheoMa).sort((a, b) => Math.max(...b.map((x) => Math.max(Math.abs(x.n.chenh), Math.abs(x.it.chenh)))) - Math.max(...a.map((x) => Math.max(Math.abs(x.n.chenh), Math.abs(x.it.chenh)))));
dong.push('## Các mẹo đã kiểm (xếp theo mức ảnh hưởng tới cỏ)', '');
for (const ds of xepHang) {
  const g = gt.giaThuyet.find((y) => y.ma === ds[0].t.ma);
  dong.push(`### ${g.ma}. ${g.noiDung}`, '');
  dong.push(`**${tenTT[g.trangThai]}.**`, '');
  for (const x of ds) dong.push(`- ${x.t.phan ? `*${x.t.phan[0].toUpperCase() + x.t.phan.slice(1)}:* ` : ''}${cauKetLuan(x)} Độ tin cậy: ${doTinCay(x)}; ${x.n.soVan.toLocaleString('vi-VN')} ván mỗi cách chơi, sai số khoảng ±${so(Math.max(x.n.saiSo, x.it.saiSo))} cỏ.${x.t.ghiChu ? ' Lưu ý: ' + x.t.ghiChu : ''}`);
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
for (const x of ketQuaTN) console.log(`  ${khoaTN(x.t)}: ${x.trangThai} | ${cauKetLuan(x)}`);
