// Giải đấu giữa các máy chơi: mỗi bàn 4 máy, xoay chỗ ngồi, so cỏ trung bình mỗi ván.
//
//   node scripts/giai_dau.js --may v002,v001,v001,v001 [--van 40000] [--seed 20261201] [--luu]
//
// Tên máy là file trong tri_thuc/may_choi/ (v001 có sẵn trong mã). --luu: ghi thành tích vào file của máy đầu tiên.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NhomLuong } from './nhom_luong.js';
import { ketQuaMay } from '../src/giai_dau.js';
import { MAY_V001 } from '../src/may.js';
import { LUAT } from '../src/luat.config.js';

const GOC = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export const THU_MUC_MAY = path.join(GOC, 'tri_thuc', 'may_choi');

export function docMay(ten) {
  const f = path.join(THU_MUC_MAY, ten + '.json');
  if (fs.existsSync(f)) {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    return { ten: j.ten, trongSo: j.trongSo, ...(j.moRong ? { moRong: j.moRong } : {}), ...(j.nao ? { nao: j.nao, heSoNao: j.heSoNao } : {}) };
  }
  if (ten === 'v001') return MAY_V001;
  throw new Error('Không có máy ' + ten);
}

const laChinh = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (laChinh) {
  const arg = (ten, md) => {
    const i = process.argv.indexOf('--' + ten);
    return i > 0 ? process.argv[i + 1] : md;
  };
  const ten = arg('may', 'v001,v001,v001,v001').split(',');
  if (ten.length !== 4) throw new Error('Cần đúng 4 máy');
  const soVan = +arg('van', 40000);
  const seed = +arg('seed', 20261201) >>> 0;
  const nhom = new NhomLuong();
  const batDau = Date.now();
  const sl = await nhom.dau(ten.map(docMay), { seed, soVan });
  nhom.dong();
  const kq = ten.map((t, i) => ({ may: t, ...ketQuaMay(sl, i) }));
  console.log(`${soVan} ván, seed ${seed}, luật ${LUAT.phienBan}, ${((Date.now() - batDau) / 1000).toFixed(1)} giây, trung bình ${(sl.gieo / sl.n).toFixed(1)} lần gieo mỗi ván`);
  for (const x of kq) console.log(`  ${x.may}: ${x.coTrungBinh.toFixed(2)} cỏ mỗi ván (chênh ${x.chenh >= 0 ? '+' : ''}${x.chenh.toFixed(2)} ± ${x.saiSo.toFixed(2)}), thắng ${(x.tiLeThang * 100).toFixed(1)}%`);
  if (process.argv.includes('--luu')) {
    const f = path.join(THU_MUC_MAY, ten[0] + '.json');
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    j.thanhTich = j.thanhTich || [];
    j.thanhTich.push({ ngay: new Date().toISOString().slice(0, 10), doiThu: ten.slice(1).join(', '), soVan, seed, phienBanLuat: LUAT.phienBan, coTrungBinh: +kq[0].coTrungBinh.toFixed(3), chenh: +kq[0].chenh.toFixed(3), saiSo: +kq[0].saiSo.toFixed(3), tiLeThang: +kq[0].tiLeThang.toFixed(4) });
    fs.writeFileSync(f, JSON.stringify(j, null, 2) + '\n');
  }
}
