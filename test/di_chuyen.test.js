// Mục III của file luật Word: ra quân, đi trên đường, dùng một nửa của đôi, lên chuồng, đi trong chuồng, thêm lượt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { the, nuoc, tomTat, di, dich, DO, XANH, VANG, LUC, CHUONG, nac } from './troGiup.js';
import { apDung, soNac } from '../src/engine.js';

test('III.1 Ra quân được khi gieo đôi hoặc 1-6, không được khi gieo số thường', () => {
  const tt = the();
  for (const g of [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [1, 6], [6, 1]]) {
    assert.deepEqual(tomTat(nuoc(tt, g)), ['raQuan:0'], `gieo ${g}`);
  }
  for (const g of [[1, 2], [2, 5], [3, 4], [5, 6]]) assert.deepEqual(tomTat(nuoc(tt, g)), ['boLuot'], `gieo ${g}`);
});

test('III.1 Ô ra quân đang có ngựa mình thì không ra quân được', () => {
  const tt = the({ ngua: { [DO]: [0] } });
  // 1-6: ngựa ở ô ra quân đi 7, không có nước ra quân
  assert.deepEqual(tomTat(nuoc(tt, [1, 6])), ['di:0:0>7']);
});

test('III.1 Ra quân dùng hết cú gieo: ngựa đặt ở ô ra quân, không đi thêm', () => {
  const { tt } = di(the(), [4, 4], 'raQuan:0');
  assert.equal(tt.ngua[DO][0], 0);
});

test('III.2 Gieo không phải đôi: một ngựa đi đủ tổng, không tách cho hai ngựa', () => {
  const tt = the({ ngua: { [DO]: [10, 20] } });
  assert.deepEqual(tomTat(nuoc(tt, [2, 5])), ['di:0:10>17', 'di:1:20>27']);
});

test('III.2 Không được vượt ngựa mình, không được đứng chung ô với ngựa mình', () => {
  const tt = the({ ngua: { [DO]: [10, 13] } });
  assert.deepEqual(tomTat(nuoc(tt, [1, 2])), ['di:1:13>16']); // ngựa 0 tới 13 là ô ngựa mình
  assert.deepEqual(tomTat(nuoc(tt, [2, 3])), ['di:1:13>18']); // ngựa 0 phải vượt 13
});

test('III.2 Không được vượt ngựa địch: gặp địch thì chỉ được đá đúng con đó', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 12)] } });
  assert.deepEqual(tomTat(nuoc(tt, [2, 3])), ['boLuot']); // 10 -> 15 phải vượt 12
});

test('III.2 Hết một vòng thì phải lên chuồng, không đi vòng thứ hai', () => {
  const tt = the({ ngua: { [DO]: [50] } });
  assert.deepEqual(tomTat(nuoc(tt, [2, 3])), ['di:0:50>55']); // tới tâm
  assert.deepEqual(tomTat(nuoc(tt, [3, 4])), ['di:0:50>57']); // vượt tâm 2 bước -> nấc 2
  assert.deepEqual(tomTat(nuoc(tt, [6, 6]).filter((n) => n.loai !== 'raQuan')), ['di:0:50>56:nua']); // 12 quá nấc 6, dùng nửa 6 vào nấc 1
});

test('III.3 Dùng một nửa ngoài đường chỉ khi không đi đủ tổng, không ra quân, không nhích được', () => {
  // Không còn ngựa ở chuồng xuất phát. 3-3: không ngựa nào đi đủ 6, không đá được.
  // Ngựa 0 (20) bị ngựa 1 chặn, ngựa 1 (21) đi 6 phải vượt địch ở 25, ngựa 2 (30) bị địch ở 32 chặn.
  const ngua = { [DO]: [20, 21, 30, nac(6)], [XANH]: [dich(XANH, 25)], [VANG]: [dich(VANG, 32)] };
  assert.deepEqual(tomTat(nuoc(the({ ngua }), [3, 3])), ['di:1:21>24:nua']);
  // Có ngựa trong chuồng nhích được thì bắt buộc nhích, không được đi một nửa.
  const ngua2 = { [DO]: [20, 21, 30, nac(4)], [XANH]: [dich(XANH, 25)], [VANG]: [dich(VANG, 32)] };
  assert.deepEqual(tomTat(nuoc(the({ ngua: ngua2 }), [3, 3])), ['nhich:3:59>60']);
});

test('III.3 Gieo đôi mà đi đủ tổng được thì không được đi một nửa ngoài đường', () => {
  const tt = the({ ngua: { [DO]: [10] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 3])), ['di:0:10>16', 'raQuan:1']);
});

test('III.4 Lên chuồng: cách tâm d ô, gieo tổng S thì lên nấc S - d', () => {
  // Cách tâm 1 ô, gieo 1+3 = 4 -> nấc 3
  assert.deepEqual(tomTat(nuoc(the({ ngua: { [DO]: [54] } }), [1, 3])), [`di:0:54>${nac(3)}`]);
  // Cách tâm 3 ô, gieo 9 -> nấc 6
  assert.deepEqual(tomTat(nuoc(the({ ngua: { [DO]: [52] } }), [4, 5])), [`di:0:52>${nac(6)}`]);
  // Đứng ở tâm, gieo 1+3 -> nấc 4
  assert.deepEqual(tomTat(nuoc(the({ ngua: { [DO]: [55] } }), [1, 3])), [`di:0:55>${nac(4)}`]);
});

test('Luật 1.2.0 (anh Hiền chốt 03/12): ở tâm gieo 1-1 chỉ còn lên nấc 2 (cả đôi vào được thì không vào bằng một nửa)', () => {
  const tt = the({ ngua: { [DO]: [55] } });
  assert.deepEqual(tomTat(nuoc(tt, [1, 1])), [`di:0:55>${nac(2)}`, 'raQuan:1']);
});

test('Luật 1.2.0: cách tâm 2 ô gieo 4-4 thì lên thẳng nấc 6, gieo 3-3 lên thẳng nấc 4; không có cách vào nấc 2 hay nấc 1', () => {
  const tt = the({ ngua: { [DO]: [53, 20] } });
  const d44 = tomTat(nuoc(tt, [4, 4]));
  assert.ok(d44.includes(`di:0:53>${nac(6)}`));
  assert.ok(!d44.some((x) => x.startsWith('di:0:') && x.endsWith(':nua')));
  const d33 = tomTat(nuoc(tt, [3, 3]));
  assert.ok(d33.includes(`di:0:53>${nac(4)}`));
  assert.ok(!d33.some((x) => x.startsWith('di:0:') && x.endsWith(':nua')));
});

test('Luật 1.2.0: cả đôi không vào được (quá nấc 6 hoặc vướng ngựa mình) thì vẫn được vào bằng một nửa', () => {
  // Quá nấc 6: cách tâm 1 ô gieo 5-5 (cả đôi tới nấc 9) thì dùng 5 vào nấc 4.
  assert.ok(tomTat(nuoc(the({ ngua: { [DO]: [54] } }), [5, 5])).includes(`di:0:54>${nac(4)}:nua`));
  // Ngựa mình ở nấc 3: cách tâm 2 ô gieo 3-3 (cả đôi tới nấc 4) bị chặn, nửa 3 vào nấc 1 thì được.
  assert.ok(tomTat(nuoc(the({ ngua: { [DO]: [53, nac(3)] } }), [3, 3])).includes(`di:0:53>${nac(1)}:nua`));
});

test('III.4 Gieo vượt quá nấc 6 thì không được đi nước đó', () => {
  assert.deepEqual(tomTat(nuoc(the({ ngua: { [DO]: [52] } }), [4, 6])), ['boLuot']); // 52 + 10 = nấc 7
});

test('III.4 Không vượt ngựa mình trong chuồng: có ngựa nấc 2 thì ngựa sau vào tối đa nấc 1', () => {
  // Ngựa 0 ở nấc 2. Ngựa 1 cách tâm 1 ô.
  const tt = the({ ngua: { [DO]: [nac(2), 54] } });
  // tổng 3 -> nấc 2 (đang có ngựa): không được; nhưng ngựa nấc 2 nhích lên 3 được vì tổng = 3
  assert.deepEqual(tomTat(nuoc(tt, [1, 2])), [`nhich:0:${nac(2)}>${nac(3)}`]);
  // tổng 5 -> nấc 4 phải vượt nấc 2: không được
  assert.deepEqual(tomTat(nuoc(tt, [2, 3])), ['boLuot']);
  // tổng 2 (1-1) -> dùng nửa 1 vào nấc ... cách tâm 1 thì nửa 1 = tâm, tổng 2 = nấc 1
  assert.ok(tomTat(nuoc(tt, [1, 1])).includes(`di:1:54>${nac(1)}`));
});

test('III.4 Được vào nấc thấp trước rồi nhích dần: ngựa 1 nấc 5, ngựa 2 vào nấc 2, ngựa 3 vào nấc 1', () => {
  let tt = the({ ngua: { [DO]: [nac(5), 53, 52] } });
  tt = di(tt, [1, 3], `di:1:53>${nac(2)}`).tt;
  tt.luot = DO;
  tt = di(tt, [1, 3], `di:2:52>${nac(1)}`).tt;
  assert.deepEqual(tt.ngua[DO].slice(0, 3).map(soNac), [5, 2, 1]);
});

test('III.4 Gieo đôi được dùng một nửa để lên chuồng: cách tâm 1, gieo 5-5 dùng 5 lên nấc 4', () => {
  const ds = tomTat(nuoc(the({ ngua: { [DO]: [54] } }), [5, 5]));
  assert.ok(ds.includes(`di:0:54>${nac(4)}:nua`));
  assert.ok(ds.includes('raQuan:1')); // không bị buộc gì: được chọn tự do
});

test('III.5 Trong chuồng lên từng nấc: từ nấc 3 lên nấc 4 cần tổng 4 hoặc gieo đôi bất kỳ', () => {
  const tt = the({ ngua: { [DO]: [nac(3), nac(6)] } }); // có ngựa nấc 6 sẵn để không vướng
  const nhich = `nhich:0:${nac(3)}>${nac(4)}`;
  assert.deepEqual(tomTat(nuoc(tt, [1, 3])), [nhich]);
  for (const g of [[2, 2], [4, 4], [6, 6], [1, 1], [3, 3], [5, 5]]) assert.ok(tomTat(nuoc(tt, g)).includes(nhich), `gieo ${g}`);
  assert.deepEqual(tomTat(nuoc(tt, [2, 3])), ['boLuot']);
  // 1-6 không dùng để nhích, chỉ ra quân
  assert.deepEqual(tomTat(nuoc(tt, [1, 6])), ['raQuan:2']);
});

test('III.5 Trong chuồng không vượt nấc và không nhích lên nấc đang có ngựa mình', () => {
  const tt = the({ ngua: { [DO]: [nac(3), nac(4)] } });
  const ds = tomTat(nuoc(tt, [2, 2]));
  assert.ok(!ds.includes(`nhich:0:${nac(3)}>${nac(4)}`));
  assert.ok(ds.includes(`nhich:1:${nac(4)}>${nac(5)}`));
});

test('III.6 Gieo đôi hoặc 1-6 được gieo tiếp, số thường thì hết lượt', () => {
  const tt = the({ ngua: { [DO]: [10] } });
  assert.equal(di(tt, [2, 2], 'di:0:10>14').tt.luot, DO);
  assert.equal(di(tt, [1, 6], 'di:0:10>17').tt.luot, DO);
  assert.equal(di(tt, [2, 3], 'di:0:10>15').tt.luot, XANH);
});

test('III.6 Đá được với số thường thì không được thêm lượt; đá bằng đôi vẫn gieo tiếp', () => {
  const tt = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 15)] } });
  assert.equal(di(tt, [2, 3], 'da:0:10>15').tt.luot, XANH);
  const tt2 = the({ ngua: { [DO]: [10], [XANH]: [dich(XANH, 14)] } });
  assert.equal(di(tt2, [2, 2], 'da:0:10>14').tt.luot, DO);
});

test('III.6 Không có nước đi hợp lệ thì mất lượt: gieo 2-5 mà không ngựa nào đi được 7', () => {
  const tt = the({ ngua: { [DO]: [10], [VANG]: [dich(VANG, 12)] } }); // đi 7 phải vượt Vàng ở 12
  assert.deepEqual(tomTat(nuoc(tt, [2, 5])), ['boLuot']);
  const sau = apDung(tt, [2, 5], nuoc(tt, [2, 5])[0]).tt;
  assert.equal(sau.luot, XANH);
  assert.deepEqual(sau.ngua, tt.ngua);
});

test('Xác nhận 30/11: gieo đôi mà không có nước hợp lệ thì vẫn được gieo tiếp', () => {
  // Ba ngựa ở nấc 6, 5, 4 (không nhích được), ngựa còn lại ở 48 bị Xanh ở 52 chặn, gieo 6-6.
  const tt = the({ ngua: { [DO]: [48, nac(6), nac(5), nac(4)], [XANH]: [dich(XANH, 52)] } });
  const ds = nuoc(tt, [6, 6]);
  assert.deepEqual(tomTat(ds), ['boLuot']);
  assert.equal(apDung(tt, [6, 6], ds[0]).tt.luot, DO);
});

test('Làm rõ 30/11: ngựa đứng ở tâm vẫn bị đá', () => {
  // Đỏ đứng ở tâm (bước 55 = ô tuyệt đối 55). Xanh cách 5 ô phía sau.
  const tt = the({ luot: XANH, ngua: { [DO]: [55], [XANH]: [dich(XANH, 50)] } });
  const ds = nuoc(tt, [2, 3]);
  assert.equal(ds.length, 1);
  assert.equal(ds[0].loai, 'da');
  const { tt: sau } = apDung(tt, [2, 3], ds[0]);
  assert.equal(sau.ngua[DO][0], CHUONG);
});

test('Làm rõ 30/11: không ngựa nào (ta hay địch) được vượt qua ngựa đang đứng ở tâm', () => {
  // Xanh không vượt được ngựa Đỏ ở tâm
  const tt = the({ luot: XANH, ngua: { [DO]: [55], [XANH]: [dich(XANH, 50)] } });
  assert.deepEqual(tomTat(nuoc(tt, [3, 4])), ['boLuot']);
  // Ngựa Đỏ khác không vượt được ngựa Đỏ ở tâm để lên chuồng; chỉ ngựa ở tâm lên được
  const tt2 = the({ ngua: { [DO]: [52, 55] } });
  assert.deepEqual(tomTat(nuoc(tt2, [2, 3])), [`di:1:55>${nac(5)}`]);
});

test('Làm rõ 30/11: chỉ ngựa đã vào chuồng đích (nấc 1-6) mới không bị đá', () => {
  // Ngựa Đỏ nằm trong chuồng các nấc. Xanh gieo đủ mọi cú: không bao giờ có nước đá.
  const tt = the({ luot: XANH, ngua: { [DO]: [nac(1), nac(3), nac(5), nac(6)], [XANH]: [dich(XANH, 50), dich(XANH, 45)] } });
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) assert.ok(nuoc(tt, [a, b]).every((n) => n.loai !== 'da'));
});
