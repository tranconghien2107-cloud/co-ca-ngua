// Máy tự điều chỉnh trọng số (YEU_CAU.md mục 3.D): tiến hoá đơn giản, giữ lại kiểu chơi tốt nhất.
//
//   node scripts/toi_uu_may.js [--tu v001] [--vong 10] [--ung-vien 4] [--van 15000] [--seed 20261201] [--ten v002] [--buoc 1]
//
// Mỗi vòng:
//   1. Tạo vài ứng viên: lấy máy vô địch, đổi ngẫu nhiên 1–2 trọng số (có thể bật yếu tố mới).
//   2. Mỗi ứng viên đấu bàn "1 ứng viên + 3 máy vô địch" (--van ván, xoay chỗ ngồi).
//   3. Ứng viên tốt nhất mà hơn rõ (chênh > 2 lần sai số) thì đấu lại bằng xúc xắc mới để tránh may mắn.
//      Lần đấu lại vẫn hơn (chênh > 0 và gộp hai lần vẫn > 2 lần sai số) thì thành vô địch mới.
// Cuối cùng, nếu có vô địch mới: lưu tri_thuc/may_choi/<ten>.json, rồi đấu xác nhận 100.000 ván với máy ban đầu.

import fs from 'node:fs';
import path from 'node:path';
import { NhomLuong } from './nhom_luong.js';
import { docMay, THU_MUC_MAY } from './giai_dau.js';
import { ketQuaMay, banThu, gopGiaiDau, soLieuGiaiDauRong } from '../src/giai_dau.js';
import { YEU_TO } from '../src/may.js';
import { XucXacSeed } from '../src/rng.js';
import { LUAT } from '../src/luat.config.js';

// Bước đổi điển hình của từng trọng số (độ lệch chuẩn khi đổi ngẫu nhiên).
const THANG_DO = {
  co: 0.5, tien: 0.04, nguy: 4, raQuan: 1.5, vaoChuong: 1.5, chanChuong: 0.8,
  moChuongDichChuaRa: 1.5, moChuongDichDaRa: 1.5, moChuongSoNho: 1.5, moChuongSoVua: 1.5, moChuongSoLon: 1.5,
  diBay: 0.6, dauDan: 0.06, nacThap: 1.5, choThau: 1.5, tranhSap1: 2,
};

const arg = (ten, md) => {
  const i = process.argv.indexOf('--' + ten);
  return i > 0 ? process.argv[i + 1] : md;
};
const tuMay = arg('tu', 'v001');
const soVong = +arg('vong', 10);
const soUngVien = +arg('ung-vien', 4);
const soVan = +arg('van', 15000);
const seedGoc = +arg('seed', 20261201) >>> 0;
const tenMoi = arg('ten', null);
const uuTien = arg('uu-tien', '').split(',').filter(Boolean); // yếu tố mới: một nửa số lần đổi rơi vào các yếu tố này
const heSoBuoc = +arg('buoc', 1); // < 1: đổi trọng số ít hơn (tinh chỉnh khi máy đã mạnh)

const ngauNhien = new XucXacSeed(seedGoc ^ 0x5bd1e995);
const deu = () => ngauNhien.u32() / 2 ** 32;
const chuan = () => Math.sqrt(-2 * Math.log(deu() + 1e-12)) * Math.cos(2 * Math.PI * deu());

function dotBien(may, vong, j) {
  const w = { ...may.trongSo };
  // Máy ghép (có bộ não): hệ số bộ não cũng được đổi như một trọng số.
  const ten = Object.keys(THANG_DO).concat(may.nao ? ['heSoNao'] : []);
  let heSoNao = may.heSoNao;
  const soDoi = 1 + (deu() < 0.4 ? 1 : 0);
  const doi = [];
  for (let k = 0; k < soDoi; k++) {
    const t = uuTien.length && deu() < 0.5 ? uuTien[Math.floor(deu() * uuTien.length)] : ten[Math.floor(deu() * ten.length)];
    if (t === 'heSoNao') heSoNao = Math.max(0.5, +(heSoNao + chuan() * 0.8 * heSoBuoc).toFixed(3));
    else w[t] = +((w[t] || 0) + chuan() * THANG_DO[t] * heSoBuoc).toFixed(4);
    doi.push(t);
  }
  if (!(w.co > 0)) w.co = 0.1; // cỏ thu ngay luôn phải được coi là tốt
  // Giữ nguyên phần mở rộng và bộ não của máy gốc (trước đây bị bỏ mất, nên chỉ dùng được cho máy tuyến tính).
  return { ...may, ten: `ung_vien_${vong}_${j}`, trongSo: w, ...(may.nao ? { heSoNao } : {}), doi };
}

const nhom = new NhomLuong();
const batDau = Date.now();
const goc = docMay(tuMay);
let voDich = { ...goc, trongSo: { ...goc.trongSo } };
const nhatKy = [];
let seedDem = seedGoc;

for (let vong = 1; vong <= soVong; vong++) {
  const ungVien = Array.from({ length: soUngVien }, (_, j) => dotBien(voDich, vong, j));
  const seed = (seedDem += 1_000_003) >>> 0;
  const kq = await nhom.dauNhieu(ungVien.map((u) => ({ ban: banThu(u, voDich), seed, soVan })));
  const kqMay = kq.map((sl) => ketQuaMay(sl, 0));
  const tot = kqMay.reduce((bi, x, i) => (x.chenh > kqMay[bi].chenh ? i : bi), 0);
  const dong = { vong, ungVien: ungVien.map((u, i) => ({ doi: u.doi, chenh: +kqMay[i].chenh.toFixed(2), saiSo: +kqMay[i].saiSo.toFixed(2) })), chapNhan: false };
  if (kqMay[tot].chenh > 2 * kqMay[tot].saiSo) {
    const seed2 = (seedDem += 1_000_003) >>> 0;
    const lai = await nhom.dau(banThu(ungVien[tot], voDich), { seed: seed2, soVan });
    const kqLai = ketQuaMay(lai, 0);
    const gop = ketQuaMay(gopGiaiDau(gopGiaiDau(soLieuGiaiDauRong(), kq[tot]), lai), 0);
    dong.dauLai = { chenh: +kqLai.chenh.toFixed(2), saiSo: +kqLai.saiSo.toFixed(2), gop: +gop.chenh.toFixed(2), saiSoGop: +gop.saiSo.toFixed(2) };
    if (kqLai.chenh > 0 && gop.chenh > 2 * gop.saiSo) {
      const { doi, ...con } = ungVien[tot];
      voDich = { ...con, ten: `vo_dich_vong_${vong}` };
      dong.chapNhan = true;
      dong.trongSoMoi = voDich.trongSo;
      if (voDich.nao) dong.heSoNaoMoi = voDich.heSoNao;
    }
  }
  nhatKy.push(dong);
  console.log(`Vòng ${vong}: tốt nhất đổi ${ungVien[tot].doi.join(', ')} chênh ${kqMay[tot].chenh.toFixed(2)} ± ${kqMay[tot].saiSo.toFixed(2)}${dong.dauLai ? `, đấu lại ${dong.dauLai.chenh} ± ${dong.dauLai.saiSo}` : ''}${dong.chapNhan ? ' → VÔ ĐỊCH MỚI' : ''} (${((Date.now() - batDau) / 1000).toFixed(0)} giây)`);
}

const ketQua = { ngay: new Date().toISOString(), tu: tuMay, soVong, soUngVien, soVan, seed: seedGoc, phienBanLuat: LUAT.phienBan, nhatKy, trongSoCuoi: voDich.trongSo, ...(voDich.nao ? { heSoNaoCuoi: voDich.heSoNao } : {}) };
if (tenMoi && voDich.ten !== goc.ten) {
  const seedXacNhan = (seedGoc + 777_777_777) >>> 0;
  const xn = ketQuaMay(await nhom.dau(banThu({ ...voDich, ten: tenMoi }, goc), { seed: seedXacNhan, soVan: 100000 }), 0);
  console.log(`Xác nhận ${tenMoi} (1) với ${tuMay} (3): 100000 ván, chênh ${xn.chenh.toFixed(2)} ± ${xn.saiSo.toFixed(2)} cỏ mỗi ván`);
  const may = {
    ten: tenMoi,
    ngay: new Date().toISOString().slice(0, 10),
    phienBanLuat: LUAT.phienBan,
    moTa: `Máy tự điều chỉnh từ ${tuMay} (${soVong} vòng tiến hoá, mỗi ứng viên ${soVan} ván).`,
    trongSo: voDich.trongSo,
    ...(voDich.moRong ? { moRong: voDich.moRong } : {}),
    ...(voDich.nao ? { heSoNao: voDich.heSoNao, nao: voDich.nao } : {}),
    yeuTo: Object.fromEntries(Object.keys(voDich.trongSo).map((k) => [k, YEU_TO[k] || ''])),
    nguon: { tu: tuMay, script: 'scripts/toi_uu_may.js', seed: seedGoc },
    thanhTich: [{ ngay: new Date().toISOString().slice(0, 10), doiThu: `${tuMay} (3 máy)`, soVan: 100000, seed: seedXacNhan, coTrungBinh: +xn.coTrungBinh.toFixed(3), chenh: +xn.chenh.toFixed(3), saiSo: +xn.saiSo.toFixed(3), tiLeThang: +xn.tiLeThang.toFixed(4) }],
  };
  fs.writeFileSync(path.join(THU_MUC_MAY, tenMoi + '.json'), JSON.stringify(may, null, 2) + '\n');
  ketQua.xacNhan = may.thanhTich[0];
}
fs.writeFileSync(path.join(THU_MUC_MAY, `toi_uu_${tenMoi || 'thu'}.json`), JSON.stringify(ketQua, null, 1) + '\n');
nhom.dong();
console.log(`Xong sau ${((Date.now() - batDau) / 1000).toFixed(0)} giây.`);
