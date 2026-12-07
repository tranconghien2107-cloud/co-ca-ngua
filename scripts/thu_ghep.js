// Thử máy ghép (máy trọng số + bộ não) với nhiều hệ số, mỗi hệ số đấu 1 máy ghép với 3 máy gốc.
//   node scripts/thu_ghep.js --nao nao_003 --goc v006 --he-so 0.5,1,2 --van 20000 [--seed 20261208]
import fs from 'node:fs';
import os from 'node:os';
import { NhomLuong } from './nhom_luong.js';
import { ketQuaMay, banThu } from '../src/giai_dau.js';

const arg = (t, md) => { const i = process.argv.indexOf('--' + t); return i > 0 ? process.argv[i + 1] : md; };
const doc = (t) => JSON.parse(fs.readFileSync(`tri_thuc/may_choi/${t}.json`, 'utf8'));
const g = doc(arg('goc', 'v006'));
const goc = { ten: g.ten, trongSo: g.trongSo, ...(g.moRong ? { moRong: g.moRong } : {}) };
const nao = doc(arg('nao', 'nao_003')).nao;
const soVan = +arg('van', 20000);
const seed = +arg('seed', 20261208) >>> 0;
const nhom = new NhomLuong(Math.max(1, os.cpus().length - 1));
for (const h of arg('he-so', '0.5,1,2').split(',').map(Number)) {
  const thu = { ...goc, ten: `${goc.ten}+nao×${h}`, nao, heSoNao: h };
  const xn = ketQuaMay(await nhom.dau(banThu(thu, goc), { seed, soVan }), 0);
  console.log(`Hệ số ${h}: ${xn.chenh >= 0 ? '+' : ''}${xn.chenh.toFixed(2)} ± ${xn.saiSo.toFixed(2)} cỏ mỗi ván (${soVan} ván, seed ${seed})`);
}
nhom.dong();
