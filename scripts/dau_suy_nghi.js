// Đấu thử máy suy nghĩ (chơi thử K ván mỗi nước, tới hết hoặc chỉ doSau lần gieo rồi lấy bộ não đoán) với 3 máy nền.
// node scripts/dau_suy_nghi.js --nen v010 --k 30 --do-sau 12 --van 2000 --seed 1
import fs from 'node:fs';
import path from 'node:path';
import { NhomLuong } from './nhom_luong.js';
import { gopGiaiDau, soLieuGiaiDauRong, ketQuaMay, banThu } from '../src/giai_dau.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const docMay = (t) => JSON.parse(fs.readFileSync(path.join('tri_thuc/may_choi', t + '.json'), 'utf8'));
const nen = docMay(arg('nen', 'v010'));
const doiThu = docMay(arg('doi-thu', arg('nen', 'v010')));
const K = +arg('k', 30), doSau = arg('do-sau', 'het') === 'het' ? null : +arg('do-sau'), soVan = +arg('van', 2000), seed = +arg('seed', 1) >>> 0;
const catBot = arg('cat-bot', null) === null ? null : +arg('cat-bot');
const chiaDoi = process.argv.includes('--chia-doi');
const doiXung = process.argv.includes('--doi-xung');
const thu = { ...nen, ten: 'nghi', suyNghi: { K, ...(chiaDoi ? { chiaDoi } : {}), ...(doiXung ? { doiXung } : {}), ...(doSau !== null ? { doSau } : {}), ...(catBot !== null ? { catBot } : {}) } };
const nhom = new NhomLuong();
const t0 = Date.now();
const viec = [];
for (let a = 0; a < soVan; a += 8) viec.push({ ban: banThu(thu, doiThu), seed, tu: a, den: Math.min(soVan, a + 8) });
const kq = (await nhom.chay(viec)).reduce((x, y) => gopGiaiDau(x, y), soLieuGiaiDauRong(4));
const r = ketQuaMay(kq, 0);
console.log(`K ${K}, doSau ${doSau ?? 'hết ván'}, catBot ${catBot ?? '-'}${chiaDoi ? ', chia đôi' : ''}${doiXung ? ', đối xứng' : ''}, ${soVan} ván, seed ${seed}: chênh ${r.chenh.toFixed(2)} ± ${r.saiSo.toFixed(2)} (${((Date.now() - t0) / 1000).toFixed(0)} giây)`);
nhom.dong?.();
process.exit(0);
