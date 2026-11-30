// Mục V của file luật Word: tính cỏ.
import test from 'node:test';
import assert from 'node:assert/strict';
import { the, di, dich, DO, XANH, VANG, LUC, nac } from './troGiup.js';
import { tinhTraKetThuc, soThanhTich, nuocHopLe, CHUONG } from '../src/engine.js';

test('V.1 Mức cỏ mỗi con bị đá theo cú gieo: 1-1, 6-6 là 4; đôi khác là 2; còn lại là 1', () => {
  const cases = [
    [[1, 1], 2, 4], [[6, 6], 12, 4], [[2, 2], 4, 2], [[5, 5], 10, 2], [[1, 6], 7, 1], [[2, 3], 5, 1],
  ];
  for (const [g, buoc, co] of cases) {
    const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 10 + buoc)] } });
    const { tt: sau } = di(tt, g, `da:0:10>${10 + buoc}`);
    assert.deepEqual(sau.co, [300 + co, 300 - co, 300, 300], `gieo ${g}`);
  }
});

test('V.2 Thầu: ngựa đầu tiên lên thẳng nấc 6, mỗi đội kia trả 6 (tổng 18)', () => {
  const tt = the({ ngua: { [DO]: [52, 40] } }); // còn đồng đội trên đường: Thầu thường
  const { tt: sau, suKien } = di(tt, [4, 5], `di:0:52>${nac(6)}`);
  assert.equal(sau.thau, DO);
  assert.deepEqual(sau.co, [318, 294, 294, 294]);
  assert.ok(suKien.some((s) => s.loai === 'thau'));
});

test('V.2a (luật 1.1.0) Thầu 1 quân: đội không còn ngựa nào khác trên đường thì mỗi đội kia trả 12, đội Thầu thu 36', () => {
  const tt = the({ ngua: { [DO]: [52] } }); // 3 ngựa còn lại ở chuồng xuất phát
  const { tt: sau, suKien } = di(tt, [4, 5], `di:0:52>${nac(6)}`);
  assert.equal(sau.thau, DO);
  assert.deepEqual(sau.co, [336, 288, 288, 288]);
  assert.ok(suKien.some((s) => s.loai === 'thau' && s.motQuan === true));
});

test('V.2a Thầu 1 quân lên thẳng từ tâm cũng nhận gấp đôi', () => {
  const { tt } = di(the({ ngua: { [DO]: [55] } }), [3, 3], `di:0:55>${nac(6)}`);
  assert.deepEqual(tt.co, [336, 288, 288, 288]);
});

test('V.2a Còn đồng đội trên đường (kể cả đứng ở ô ra quân) thì chỉ là Thầu thường', () => {
  for (const p of [0, 30]) {
    const tt = the({ ngua: { [DO]: [52, p] } });
    const { tt: sau, suKien } = di(tt, [4, 5], `di:0:52>${nac(6)}`);
    assert.deepEqual(sau.co, [318, 294, 294, 294], `đồng đội ở bước ${p}`);
    assert.ok(suKien.some((s) => s.loai === 'thau' && s.motQuan === false));
  }
});

test('V.2a (xác nhận 30/11) Ván đã có Thầu thì đội chỉ có 1 ngựa lên thẳng 6 tính như bình thường: thu 3 mỗi đội chưa có mốc 6, không Thầu', () => {
  const tt = the({ thau: XANH, ngua: { [DO]: [52], [XANH]: [nac(6)] } });
  const { tt: sau, suKien } = di(tt, [4, 5], `di:0:52>${nac(6)}`);
  assert.equal(sau.thau, XANH);
  assert.deepEqual(sau.co, [306, 300, 297, 297]);
  assert.ok(suKien.every((s) => s.loai !== 'thau'));
});

test('V.2a (xác nhận 30/11) Đồng đội bị đá về chuồng xuất phát thì không còn tính là trên sân', () => {
  let tt = the({ luot: XANH, ngua: { [DO]: [52, 30], [XANH]: [dich(XANH, 25)] } });
  tt = di(tt, [2, 3], 'da:0:' + dich(XANH, 25) + '>' + dich(XANH, 30)).tt; // Xanh đá ngựa Đỏ ở bước 30
  assert.equal(tt.ngua[DO][1], -1);
  tt.luot = DO;
  tt = di(tt, [4, 5], `di:0:52>${nac(6)}`).tt;
  assert.equal(tt.co[DO], 299 + 36);
});

test('V.2a Đội đã có ngựa trong chuồng đích thì không thể lên Thầu (không vượt ngựa mình trong chuồng), nên chỉ ngựa trên đường quyết định Thầu 1 quân', () => {
  const tt = the({ ngua: { [DO]: [52, nac(3)] } });
  assert.ok(nuocHopLe(tt, [4, 5]).every((n) => n.den !== nac(6)));
});

test('V.2a Đội đã có ngựa ở nấc 6 vẫn trả 12 khi có Thầu 1 quân, Thầu không thu thêm khoản mốc 6', () => {
  const { tt } = di(the({ ngua: { [DO]: [52], [XANH]: [nac(6)] } }), [4, 5], `di:0:52>${nac(6)}`);
  assert.deepEqual(tt.co, [336, 288, 288, 288]);
});

test('V.2 Thầu lên thẳng từ tâm cũng tính', () => {
  const { tt } = di(the({ ngua: { [DO]: [55] } }), [3, 3], `di:0:55>${nac(6)}`);
  assert.equal(tt.thau, DO);
});

test('V.2 Nhích từ nấc 5 lên 6 không phải Thầu', () => {
  const { tt } = di(the({ ngua: { [DO]: [nac(5)] } }), [2, 4], `nhich:0:${nac(5)}>${nac(6)}`);
  assert.equal(tt.thau, null);
  assert.deepEqual(tt.co, [306, 298, 298, 298]); // đối kháng mốc 6 kiểu nhích: 2 mỗi đội
});

test('V.2 Thầu vẫn tính dù lên sau đội khác (đội đó nhích lên 6). Đội Thầu vẫn trả 2 cho đội nhích trước', () => {
  let tt = the({ luot: XANH, ngua: { [DO]: [52, 40], [XANH]: [dich(XANH, 0), nac(5)] } });
  // Xanh nhích nấc 5 -> 6 bằng 2-2: thu 2 của mỗi đội chưa có mốc 6
  tt = di(tt, [2, 2], `nhich:1:${nac(5)}>${nac(6)}`).tt;
  assert.deepEqual(tt.co, [298, 306, 298, 298]);
  tt.luot = DO;
  tt = di(tt, [4, 5], `di:0:52>${nac(6)}`).tt;
  assert.equal(tt.thau, DO);
  assert.deepEqual(tt.co, [316, 300, 292, 292]);
});

test('V.2 Đã có Thầu thì ngựa lên thẳng 6 sau đó không là Thầu, thu 3 mỗi đội chưa có mốc 6', () => {
  const tt = the({ luot: XANH, thau: DO, ngua: { [DO]: [nac(6)], [XANH]: [52] } });
  // Ví dụ V.3: Xanh lên thẳng 6 khi 2 đội kia chưa có 6 -> thu 3 x 2 = 6
  const { tt: sau } = di(tt, [4, 5], `di:0:52>${nac(6)}`);
  assert.equal(sau.thau, DO);
  assert.deepEqual(sau.co, [300, 306, 297, 297]);
});

test('V.3 Ví dụ: Đỏ lên Thầu thu 18; sau đó Xanh nhích lên 6 khi 2 đội kia chưa có 6 thu 4', () => {
  let tt = the({ ngua: { [DO]: [52, 40], [XANH]: [nac(5)] } });
  tt = di(tt, [4, 5], `di:0:52>${nac(6)}`).tt;
  assert.deepEqual(tt.co, [318, 294, 294, 294]);
  tt.luot = XANH;
  tt = di(tt, [3, 3], `nhich:0:${nac(5)}>${nac(6)}`).tt;
  assert.deepEqual(tt.co, [318, 298, 292, 292]);
});

test('V.3 Đội lên mốc 6 sau cùng không thu được gì', () => {
  const tt = the({ luot: LUC, thau: DO, ngua: { [DO]: [nac(6)], [XANH]: [nac(6)], [VANG]: [nac(6)], [LUC]: [nac(5)] } });
  const { tt: sau } = di(tt, [3, 3], `nhich:0:${nac(5)}>${nac(6)}`);
  assert.deepEqual(sau.co, [300, 300, 300, 300]);
});

test('V.4 Ví dụ: Đỏ có nấc 6, ngựa khác cách tâm 1 gieo 6 lên thẳng nấc 5, thu 3 mỗi đội chưa chốt mốc 5 (kể cả Xanh có nấc 5 mà chưa có 6)', () => {
  const tt = the({ thau: DO, ngua: { [DO]: [nac(6), 54], [XANH]: [nac(5)] } });
  const { tt: sau } = di(tt, [2, 4], `di:1:54>${nac(5)}`);
  assert.deepEqual(sau.co, [309, 297, 297, 297]);
});

test('V.4 Mốc 5 nhích từ nấc 4 thu 2; đội đã chốt mốc 5 thì không phải trả', () => {
  const tt = the({ thau: XANH, ngua: { [DO]: [nac(6), nac(4)], [XANH]: [nac(6), nac(5)] } });
  const { tt: sau } = di(tt, [2, 3], `nhich:1:${nac(4)}>${nac(5)}`);
  assert.deepEqual(sau.co, [304, 300, 298, 298]);
});

test('V.4 Chốt từ trên xuống: chưa có nấc 6 thì ngựa vào nấc 5 hay 4 không chốt mốc nào', () => {
  const tt = the({ ngua: { [DO]: [54, 53] } });
  const a = di(tt, [2, 4], `di:0:54>${nac(5)}`).tt;
  assert.deepEqual(a.co, [300, 300, 300, 300]);
});

test('V.4 Ngựa lên thẳng 6 thì đội chỉ có mốc 6; mốc 5 phải chờ ngựa sau lên nấc 5', () => {
  let tt = the({ thau: XANH, ngua: { [DO]: [52, 50], [XANH]: [nac(6)] } });
  tt = di(tt, [4, 5], `di:0:52>${nac(6)}`).tt; // lên thẳng 6 sau khi đã có Thầu: thu 3 mỗi đội chưa có 6
  assert.deepEqual(tt.co, [306, 300, 297, 297]);
  assert.equal(tt.thau, XANH);
  tt.luot = DO;
  tt = di(tt, [4, 6], `di:1:50>${nac(5)}`).tt; // lên thẳng 5: thu 3 mỗi đội chưa chốt mốc 5, kể cả Xanh
  assert.deepEqual(tt.co, [315, 297, 294, 294]);
});

test('V.4 Mốc 4: cần đã có nấc 6 và nấc 5; lên thẳng thu 3, nhích thu 2', () => {
  const tt = the({ thau: DO, ngua: { [DO]: [nac(6), nac(5), 54, nac(3)] } });
  const thang = di(the({ thau: DO, ngua: { [DO]: [nac(6), nac(5), 54] } }), [2, 3], `di:2:54>${nac(4)}`).tt;
  assert.deepEqual(thang.co, [309, 297, 297, 297]);
  const nhich = di(tt, [1, 3], `nhich:3:${nac(3)}>${nac(4)}`).tt;
  assert.deepEqual(nhich.co, [306, 298, 298, 298]);
});

test('V.5 Sập 1: ngựa rơi vào nấc 1 thì đội mất 6, trả mỗi đội còn lại 2', () => {
  const { tt } = di(the({ ngua: { [DO]: [53] } }), [1, 2], `di:0:53>${nac(1)}`);
  assert.deepEqual(tt.co, [294, 302, 302, 302]);
});

test('V.5 Sập 1 độc lập: con sau, đội đã có mốc, vẫn mất 6', () => {
  const tt = the({ thau: DO, ngua: { [DO]: [nac(6), nac(5), nac(4), 53] } });
  const { tt: sau } = di(tt, [1, 2], `di:3:53>${nac(1)}`);
  assert.deepEqual(sau.co, [294, 302, 302, 302]);
});

test('V.6 Ví dụ so thành tích: Xanh nấc 6, 4, 3; Đỏ nấc 6, 5 và 2 ngựa ở chuồng -> Đỏ hơn', () => {
  const xanh = [nac(6), nac(4), nac(3), CHUONG];
  const doo = [nac(6), nac(5), CHUONG, CHUONG];
  assert.ok(soThanhTich(doo, xanh) > 0);
  assert.ok(soThanhTich(xanh, doo) < 0);
  assert.equal(soThanhTich([20, 5, CHUONG, CHUONG], [5, 20, CHUONG, CHUONG]), 0); // cùng vị trí là hoà
});

function traKetThuc(ngua, thang = LUC) {
  const ds = tinhTraKetThuc(ngua, thang);
  const m = {};
  for (const x of ds) m[x.doi] = x.co;
  return { m, tong: ds.reduce((s, x) => s + x.co, 0) };
}
const coSau = (...p) => [nac(6), ...p, ...Array(3 - p.length).fill(CHUONG)];
const chay = (...p) => [...p, ...Array(4 - p.length).fill(CHUONG)];

test('V.6 Trường hợp thường: tốt nhất trả 6, thứ hai trả 8, kém nhất trả 10, đội thắng thu 24', () => {
  const r = traKetThuc([coSau(nac(5)), coSau(nac(4)), coSau(nac(3)), []]);
  assert.deepEqual(r.m, { 0: 6, 1: 8, 2: 10 });
  assert.equal(r.tong, 24);
});

test('V.6 Hoà hạng nhất và nhì: cùng trả 8, thu 26. Hoà nhì và ba: cùng trả 10, thu 26. Ba đội hoà: mỗi đội 10, thu 30', () => {
  let r = traKetThuc([coSau(nac(5)), coSau(nac(5)), coSau(nac(3)), []]);
  assert.deepEqual(r.m, { 0: 8, 1: 8, 2: 10 });
  assert.equal(r.tong, 26);
  r = traKetThuc([coSau(nac(5)), coSau(nac(3)), coSau(nac(3)), []]);
  assert.deepEqual(r.m, { 0: 6, 1: 10, 2: 10 });
  assert.equal(r.tong, 26);
  r = traKetThuc([coSau(20), coSau(20), coSau(20), []]);
  assert.deepEqual(r.m, { 0: 10, 1: 10, 2: 10 });
  assert.equal(r.tong, 30);
});

test('V.6 Cháy: chưa có ngựa nấc 6 (có nấc 5 vẫn cháy) trả 20', () => {
  // 1 đội cháy: 20 + 6 + 8 = 34
  let r = traKetThuc([coSau(nac(5)), coSau(nac(4)), chay(nac(5), nac(4)), []]);
  assert.deepEqual(r.m, { 0: 6, 1: 8, 2: 20 });
  assert.equal(r.tong, 34);
  // 1 đội cháy, 2 đội còn lại hoà: 20 + 8 + 8 = 36
  r = traKetThuc([coSau(nac(5)), coSau(nac(5)), chay(30), []]);
  assert.equal(r.tong, 36);
  // 2 đội cháy: 20 + 20 + 6 = 46
  r = traKetThuc([coSau(), chay(nac(5)), chay(), []]);
  assert.deepEqual(r.m, { 0: 6, 1: 20, 2: 20 });
  assert.equal(r.tong, 46);
  // Cả 3 đội cháy: mỗi đội 40, thu 120
  r = traKetThuc([chay(nac(5)), chay(), chay(54), []]);
  assert.deepEqual(r.m, { 0: 40, 1: 40, 2: 40 });
  assert.equal(r.tong, 120);
});

test('V.6 Đội chốt đủ mốc 6, 5, 4, 3 thì thắng, ván dừng ngay; mốc 3 không có khoản cỏ đối kháng', () => {
  const tt = the({ thau: DO, ngua: { [DO]: [nac(6), nac(5), nac(4), 54] } });
  const { tt: sau, suKien } = di(tt, [1, 3], `di:3:54>${nac(3)}`);
  assert.equal(sau.thang, DO);
  assert.equal(sau.luot, DO); // không chuyển lượt
  // Cả 3 đội kia chưa có nấc 6: cháy cả ba, mỗi đội trả 40. Không có khoản mốc 3.
  assert.deepEqual(sau.co, [420, 260, 260, 260]);
  assert.ok(!suKien.some((s) => s.lyDo === 'moc3'));
  assert.deepEqual(nuocHopLe(sau, [1, 1]), []);
});

test('V.6 Thắng bằng gieo đôi thì ván vẫn dừng ngay, không gieo tiếp', () => {
  const tt = the({ thau: DO, ngua: { [DO]: [nac(6), nac(5), nac(4), nac(2)], [XANH]: [nac(6)] } });
  const { tt: sau } = di(tt, [4, 4], `nhich:3:${nac(2)}>${nac(3)}`);
  assert.equal(sau.thang, DO);
  // Xanh có nấc 6 nên không cháy, là đội không cháy duy nhất: trả 6. Vàng, Lục cháy: trả 20.
  assert.deepEqual(sau.co, [346, 294, 280, 280]);
});
