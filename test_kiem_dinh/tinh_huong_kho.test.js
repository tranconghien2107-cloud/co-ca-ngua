// Kiểm định: các tình huống luật khó, viết bởi luồng kiểm định (không phải luồng xây dựng).
// Vị trí ngựa Đỏ theo bước của Đỏ (= ô tuyệt đối). Ngựa địch đặt bằng dich(đội, ô theo bước Đỏ).
import test from 'node:test';
import assert from 'node:assert/strict';
import { the, nuoc, tomTat, di, dich, DO, XANH, VANG, LUC, CHUONG, nac } from '../test/troGiup.js';
import { apDung } from '../src/engine.js';

const TAM = 55;
const sauNuoc = (tt, g, i = 0) => apDung(tt, g, nuoc(tt, g)[i]);

// ---------------------------------------------------------------- Tâm
test('KĐ Tâm: ngựa địch đứng ở tâm của chính nó (ô 13 theo Đỏ) vẫn bị đá', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [TAM] } }); // tâm Xanh = ô 13
  assert.equal(dich(XANH, 13), TAM);
  assert.deepEqual(tomTat(nuoc(tt, [1, 2])), ['da:0:10>13']);
  const { tt: s } = di(tt, [1, 2], 'da:0:10>13');
  assert.equal(s.ngua[XANH][0], CHUONG);
  assert.deepEqual(s.co, [301, 299, 300, 300]);
});

test('KĐ Tâm: địch đứng ở tâm của Đỏ chặn Đỏ lên chuồng; đúng số thì phải đá', () => {
  const tt = the({ ngua: { [DO]: [50], [XANH]: [dich(XANH, TAM)] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 4])), ['boLuot']); // 50+7 lẽ ra vào nấc 2, nhưng không vượt được ngựa ở tâm
  assert.deepEqual(tomTat(nuoc(tt, [2, 3])), ['da:0:50>55']);
});

test('KĐ Tâm: ngựa mình ở tâm chặn ngựa mình phía sau lên chuồng', () => {
  const tt = the({ ngua: { [DO]: [50, TAM] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 4])), ['boLuot']);
  // 2-2: ngựa ở tâm lên nấc 4 (cả tổng); luật 1.2.0 bỏ cách vào nấc 2 bằng một nửa; ngựa 50 đi 4 tới 54, không vượt được tâm.
  const ds = tomTat(nuoc(tt, [2, 2]));
  assert.deepEqual(ds, ['di:0:50>54', 'di:1:55>59', 'raQuan:2'].sort());
});

test('KĐ Tâm: địch không được đi vượt qua ngựa Đỏ đang đứng ở tâm Đỏ', () => {
  // Tâm Đỏ là ô 55; với Xanh đó là bước 41. Xanh ở bước 40.
  const tt = the({ luot: XANH, ngua: { [DO]: [TAM], [XANH]: [40] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 4])), ['boLuot']);
  assert.deepEqual(tomTat(nuoc(tt, [1, 1])), ['da:0:40>41']); // 1-1: nửa 1 đá ngựa ở tâm
});

test('KĐ Tâm: ô tâm trống thì địch đi qua bình thường (ngựa trong chuồng đích không chặn đường)', () => {
  const tt = the({ luot: XANH, ngua: { [DO]: [nac(3)], [XANH]: [40] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 4])), ['di:0:40>47']);
});

test('KĐ Tâm: đá dây chuyền dừng ở tâm, không đi tiếp vào chuồng', () => {
  const tt = the({ ngua: { [DO]: [41], [XANH]: [dich(XANH, 48), dich(XANH, TAM)] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 4])), ['da:0:41>48,0:48>55']);
});

// ---------------------------------------------------------------- Chuồng 1-6 an toàn
test('KĐ Chuồng: ngựa ở nấc 1..6 không bao giờ là mục tiêu đá', () => {
  for (let k = 1; k <= 6; k++) {
    const tt = the({ luot: XANH, ngua: { [DO]: [nac(k)], [XANH]: [30] } });
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) assert.ok(nuoc(tt, [a, b]).every((n) => n.loai !== 'da'));
  }
});

// ---------------------------------------------------------------- Không vượt ngựa
test('KĐ Không vượt: ngựa địch chắn giữa đường thì không đi được tổng lớn hơn', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 13)] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 4])), ['boLuot']);
});

test('KĐ Không vượt: gieo đôi, địch cách nửa và địch khác cách cả tổng: phải đá con gần rồi nối', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 13)], [VANG]: [dich(VANG, 16)] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 3])), ['da:0:10>13,0:13>16']);
});

// ---------------------------------------------------------------- Đá liên tiếp, đá hết
test('KĐ Đá: số thường, 2 ngựa mình, 3 địch cách đúng tổng: đá cả 3, mỗi con 1 cỏ, hết lượt', () => {
  const tt = the({ ngua: { [DO]: [0, 20], [XANH]: [dich(XANH, 7), dich(XANH, 14)], [VANG]: [dich(VANG, 27)] } });
  const ds = nuoc(tt, [3, 4]);
  assert.equal(ds.length, 1);
  assert.equal(ds[0].soCon, 3);
  const { tt: s } = apDung(tt, [3, 4], ds[0]);
  assert.deepEqual(s.co, [303, 298, 299, 300]);
  assert.equal(s.luot, XANH);
});

test('KĐ Đá: 2-5 không đá được ngựa cách 2, 5, 14 (chỉ đúng 7)', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 12)] } });
  assert.ok(nuoc(tt, [2, 5]).every((n) => n.loai !== 'da'));
  const t2 = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 24)] } });
  assert.ok(nuoc(t2, [2, 5]).every((n) => n.loai !== 'da'));
});

test('KĐ Đá: 4-4 đá liên tiếp xen kẽ 4 và 8 (ô 4, 12, 16), mỗi con 2 cỏ, được gieo tiếp', () => {
  const tt = the({ ngua: { [DO]: [0], [XANH]: [dich(XANH, 4), dich(XANH, 12)], [LUC]: [dich(LUC, 16)] } });
  const ds = nuoc(tt, [4, 4]);
  assert.deepEqual(tomTat(ds), ['da:0:0>4,0:4>12,0:12>16']);
  const { tt: s } = apDung(tt, [4, 4], ds[0]);
  assert.deepEqual(s.co, [306, 296, 300, 298]);
  assert.equal(s.luot, DO);
});

test('KĐ Đá: có nhiều cách đá thì chỉ giữ cách đá nhiều con nhất', () => {
  // 5-5 từ ô 0: đá ô 5 rồi nối 5 tới ô 10 (2 con), hay đi thẳng 10? Không vượt được ô 5 nên chỉ có 1 cách.
  // Ngựa A ô 0, ngựa B ô 30. Địch ở 5, 10 (A nối được) và 35 (B). Max = 3.
  const tt = the({ ngua: { [DO]: [0, 30], [XANH]: [dich(XANH, 5), dich(XANH, 10)], [VANG]: [dich(VANG, 35)] } });
  const ds = nuoc(tt, [5, 5]);
  assert.ok(ds.every((n) => n.soCon === 3));
});

test('KĐ Đá: 6-6 đá thì mỗi con 4 cỏ; 1-1 cũng 4', () => {
  const tt = the({ ngua: { [DO]: [0], [XANH]: [dich(XANH, 6)] } });
  assert.deepEqual(sauNuoc(tt, [6, 6]).tt.co, [304, 296, 300, 300]);
  const t2 = the({ ngua: { [DO]: [0], [XANH]: [dich(XANH, 1)] } });
  assert.deepEqual(sauNuoc(t2, [1, 1]).tt.co, [304, 296, 300, 300]);
});

test('KĐ Đá: ra quân đá bằng 1-6 rồi nối đúng 7', () => {
  const tt = the({ ngua: { [XANH]: [dich(XANH, 0), dich(XANH, 7)] } });
  assert.deepEqual(tomTat(nuoc(tt, [1, 6])), [`da:0:${CHUONG}>0,0:0>7`]);
});

test('KĐ Đá (chờ xác nhận): đá bằng 1-6 thì vẫn gieo tiếp, theo file Word mục III.6', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 17)] } });
  assert.equal(sauNuoc(tt, [1, 6]).tt.luot, DO);
});

// ---------------------------------------------------------------- Mốc 3, kết thúc
test('KĐ Mốc 3: đội có 6,5,4 vào nấc 3 thì thắng ngay, không có cỏ mốc 3, không gieo tiếp dù gieo đôi', () => {
  // Đỏ ở bước 54 (cách tâm 1), gieo 2-2: tổng 4 -> nấc 3. Ba đội kia chưa có nấc 6 -> cả ba cháy, mỗi đội 40.
  const tt = the({ ngua: { [DO]: [nac(6), nac(5), nac(4), 54] } });
  const ds = tomTat(nuoc(tt, [2, 2]));
  assert.ok(ds.includes('di:3:54>58'));
  const { tt: s } = di(tt, [2, 2], 'di:3:54>58');
  assert.equal(s.thang, DO);
  assert.deepEqual(s.co, [420, 260, 260, 260]);
  assert.deepEqual(nuoc(s, [3, 3]), []);
});

test('KĐ Mốc 3: nhích từ nấc 2 lên 3 bằng tổng 3 cũng thắng; xếp hạng thường 6/8/10', () => {
  const tt = the({ ngua: { [DO]: [nac(6), nac(5), nac(4), nac(2)], [XANH]: [nac(6), nac(5)], [VANG]: [nac(6), 40], [LUC]: [nac(6)] } });
  const { tt: s } = di(tt, [1, 2], 'nhich:3:57>58');
  assert.equal(s.thang, DO);
  // Xanh hạng 1 (6,5) trả 6; Vàng (6, 40) hạng 2 trả 8; Lục (6) hạng 3 trả 10.
  assert.deepEqual(s.co, [324, 294, 292, 290]);
});

test('KĐ Mốc 3: đội có 6,5,3 (chưa có 4) thì chưa thắng; 3 lên 4 là chốt mốc 4, vẫn chưa thắng', () => {
  const tt = the({ ngua: { [DO]: [nac(6), nac(5), nac(3)] } });
  const { tt: s } = di(tt, [1, 3], 'nhich:2:58>59');
  assert.equal(s.thang, null);
  assert.deepEqual(s.co, [306, 298, 298, 298]); // mốc 4 nhích: mỗi đội chưa có mốc 4 trả 2
});

// ---------------------------------------------------------------- Thầu
test('KĐ Thầu: đội khác đã nhích lên 6 trước thì vẫn trả 6 cho Thầu (Thầu thường, còn đồng đội trên đường)', () => {
  const tt = the({ ngua: { [DO]: [52, 20], [XANH]: [nac(6)] } });
  const { tt: s } = di(tt, [4, 5], 'di:0:52>61');
  assert.equal(s.thau, DO);
  assert.deepEqual(s.co, [318, 294, 294, 294]);
});

test('KĐ Thầu 1 quân (1.1.0): chỉ còn con Thầu trên đường, 3 ngựa ở chuồng xuất phát: mỗi đội trả 12, kể cả đội đã có nấc 6', () => {
  const tt = the({ ngua: { [DO]: [52], [XANH]: [nac(6)] } });
  const { tt: s } = di(tt, [4, 5], 'di:0:52>61');
  assert.equal(s.thau, DO);
  assert.deepEqual(s.co, [336, 288, 288, 288]);
});

test('KĐ Thầu 1 quân (1.1.0): đồng đội đứng ở tâm hoặc ô ra quân vẫn là trên sân, nên chỉ là Thầu thường', () => {
  // Đồng đội ở ô ra quân (bước 0) và đồng đội ở tâm (con Thầu từ 50 không vượt được tâm, nên thử con ở tâm lên Thầu, đồng đội ở 0).
  const t1 = the({ ngua: { [DO]: [TAM, 0] } });
  assert.deepEqual(di(t1, [3, 3], 'di:0:55>61').tt.co, [318, 294, 294, 294]);
  const t2 = the({ ngua: { [DO]: [52, 10] } });
  assert.deepEqual(di(t2, [4, 5], 'di:0:52>61').tt.co, [318, 294, 294, 294]);
});

test('KĐ Thầu 1 quân (1.1.0): Thầu đã có rồi thì đội khác lên thẳng 6 một mình chỉ thu 3 mỗi đội chưa có mốc 6, không gấp đôi', () => {
  const tt = the({ ngua: { [DO]: [52], [XANH]: [nac(6)] }, thau: XANH });
  assert.deepEqual(di(tt, [4, 5], 'di:0:52>61').tt.co, [306, 300, 297, 297]);
});

test('KĐ Thầu: đã có nấc 5 mà chưa có 6 thì không lên thẳng 6 được', () => {
  const tt = the({ ngua: { [DO]: [52, nac(5)] } });
  assert.ok(!tomTat(nuoc(tt, [4, 5])).includes('di:0:52>61'));
});

// ---------------------------------------------------------------- Sập 1
test('KĐ Sập 1: vào nấc 1 bằng số thường từ ngoài đường mất 6', () => {
  const tt = the({ ngua: { [DO]: [52] } });
  const { tt: s } = di(tt, [1, 3], 'di:0:52>56');
  assert.deepEqual(s.co, [294, 302, 302, 302]);
});

// ---------------------------------------------------------------- Buộc ra quân (hướng đang chờ xác nhận)
test('KĐ Buộc ra quân (1.1.0): xét các ô PHÍA TRƯỚC ô ra quân; địch sau lưng không tính', () => {
  // Địch đứng 2 ô phía trước ô ra quân Đỏ (ô 2) -> buộc ra quân.
  const truoc = the({ ngua: { [DO]: [30], [XANH]: [dich(XANH, 2)] } });
  assert.deepEqual(tomTat(nuoc(truoc, [3, 3])), ['raQuan:1']);
  // Địch đứng 2 ô sau lưng ô ra quân (ô 54) -> không buộc.
  const sau = the({ ngua: { [DO]: [30], [XANH]: [dich(XANH, 54)] } });
  assert.ok(tomTat(nuoc(sau, [3, 3])).length > 1);
  // Ngựa mình ở ô 5 chắn trước địch ở ô 9 -> không buộc; địch ở ô 12 là ô xa nhất còn tính, ô 13 thì không.
  const chan = the({ ngua: { [DO]: [5, 30], [XANH]: [dich(XANH, 9)] } });
  assert.ok(tomTat(nuoc(chan, [3, 3])).length > 1);
  assert.deepEqual(tomTat(nuoc(the({ ngua: { [DO]: [30], [XANH]: [dich(XANH, 12)] } }), [3, 3])), ['raQuan:1']);
  assert.ok(tomTat(nuoc(the({ ngua: { [DO]: [30], [XANH]: [dich(XANH, 13)] } }), [3, 3])).length > 1);
});

test('KĐ Thầu 1 quân (1.1.0, anh Hiền xác nhận 30/11): đồng đội vừa bị đá về chuồng không tính là trên sân', () => {
  // Xanh đá ngựa Đỏ ở ô 20 (Đỏ còn con ở 52), rồi Đỏ lên thẳng 6: chỉ còn con Thầu trên sân -> Thầu 1 quân.
  let tt = the({ luot: XANH, ngua: { [DO]: [52, 20], [XANH]: [dich(XANH, 17)] } });
  tt = di(tt, [1, 2], `da:0:${dich(XANH, 17)}>${dich(XANH, 20)}`).tt;
  assert.equal(tt.ngua[DO][1], CHUONG);
  assert.equal(tt.luot, VANG);
  tt.luot = DO;
  const { tt: s } = di(tt, [4, 5], 'di:0:52>61');
  assert.deepEqual(s.co, [335, 289, 288, 288]); // 299 + 36, Xanh 301 - 12
});

// ---------------------------------------------------------------- Luật 1.2.0 (chốt 03/12/2026)
test('KĐ 1.2.0: cách tâm 2 ô gieo 4-4 thì chỉ lên thẳng nấc 6, không có cách vào nấc 2 bằng một nửa', () => {
  const ds = tomTat(nuoc(the({ ngua: { [DO]: [53] } }), [4, 4]));
  assert.ok(ds.includes('di:0:53>61'));
  assert.ok(!ds.some((x) => x.endsWith(':nua')));
});

test('KĐ 1.2.0: ở tâm gieo 1-1 chỉ lên nấc 2, không còn nhích nấc 1 (sập 1)', () => {
  const ds = tomTat(nuoc(the({ ngua: { [DO]: [TAM, 10, 20, 30] } }), [1, 1]));
  assert.ok(ds.includes('di:0:55>57'));
  assert.ok(!ds.includes('di:0:55>56:nua'));
});

test('KĐ 1.2.0: cả đôi quá nấc 6 thì vẫn được vào bằng một nửa (cách tâm 1 ô, 5-5 vào nấc 4)', () => {
  const ds = tomTat(nuoc(the({ ngua: { [DO]: [54, 10, 20, 30] } }), [5, 5]));
  assert.ok(ds.includes('di:0:54>59:nua'));
});

test('KĐ 1.2.0: cả đôi vướng ngựa mình trong chuồng thì vẫn được vào bằng một nửa', () => {
  // Ngựa mình ở nấc 3; ngựa ở tâm gieo 2-2: cả đôi lên nấc 4 bị chặn (không vượt nấc 3), một nửa lên nấc 2 được.
  const ds = tomTat(nuoc(the({ ngua: { [DO]: [TAM, nac(3), 10, 20] } }), [2, 2]));
  assert.ok(!ds.includes('di:0:55>59'));
  assert.ok(ds.includes('di:0:55>57:nua'));
});
