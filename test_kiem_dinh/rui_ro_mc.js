// Kiểm định khả năng bị đá ở lượt sau bằng mô phỏng độc lập (không dùng src/rui_ro.js).
// Mô phỏng ĐÚNG THỨ TỰ: 3 đội địch lần lượt đi trọn lượt của mình (kể cả gieo tiếp, không giới hạn),
// đội sau đi trên thế cờ mà đội trước để lại. Đội địch chọn nước như máy v001 (giống giả định của rui_ro.js).
import { nuocHopLe, apDung, saoChep, TAM, CHUONG } from '../src/engine.js';
import { XucXacSeed } from '../src/rng.js';
import { MAY_V001, taoChonNuoc } from '../src/may.js';

/**
 * @returns {{ ngua:number, tong:number, motDoi:number[] }[]}
 *   tong: khả năng bị đá trước lượt mình (3 đội đi nối tiếp, thật).
 *   noiTiep[e]: khả năng bị đội e đá, theo đúng thứ tự đi (cộng lại bằng tong).
 *   motDoi[e]: khả năng bị đội e đá nếu chỉ một mình đội e đi trên thế cờ hiện tại.
 * Nếu tt.luot === doiMinh (mình còn gieo tiếp) thì mình đi hết lượt trước (máy v001), ngựa mình ra quân trong
 * lúc đó cũng được theo dõi.
 */
export function ruiRoMoPhong(tt, doiMinh, soLan, seed = 1) {
  const chon = taoChonNuoc(MAY_V001);
  const conGieo = tt.thang === null && tt.luot === doiMinh;
  const nguaTren = [];
  tt.ngua[doiMinh].forEach((p, h) => { if ((p >= 0 && p <= TAM) || (conGieo && p === CHUONG)) nguaTren.push(h); });
  const dem = nguaTren.map(() => 0);
  const demNoi = nguaTren.map(() => [0, 0, 0, 0]);
  const demMot = nguaTren.map(() => [0, 0, 0, 0]);
  const xx = new XucXacSeed(seed);

  const choiLuot = (t, e) => {
    t.luot = e;
    for (;;) {
      const g = xx.gieo();
      const ds = nuocHopLe(t, g);
      const i = ds.length === 1 ? 0 : chon(t, g, ds);
      const s = apDung(t, g, ds[i]).tt;
      if (s.thang !== null || s.luot !== e) return s;
      t = s;
    }
  };

  // Như choiLuot nhưng sau mỗi lần gieo, ngựa mình đang trên đường mà về chuồng thì gọi biDa(h).
  const choiLuotTheoDoi = (t, e, _truoc, biDa) => {
    t.luot = e;
    for (;;) {
      const g = xx.gieo();
      const ds = nuocHopLe(t, g);
      const i = ds.length === 1 ? 0 : chon(t, g, ds);
      const s = apDung(t, g, ds[i]).tt;
      t.ngua[doiMinh].forEach((p, h) => { if (p >= 0 && p <= TAM && s.ngua[doiMinh][h] === CHUONG) biDa(h); });
      if (s.thang !== null || s.luot !== e) return s;
      t = s;
    }
  };

  for (let k = 0; k < soLan; k++) {
    // Mình gieo tiếp (nếu còn), rồi nối tiếp 3 đội. Ngựa bị đá ở bước nào thì ghi cho đội đó.
    let t = saoChep(tt);
    if (conGieo) t = choiLuot(t, doiMinh);
    for (let b = 1; b < 4 && t.thang === null; b++) {
      const e = (doiMinh + b) % 4;
      const truoc = t.ngua[doiMinh].slice();
      t = choiLuotTheoDoi(t, e, truoc, (h) => { const j = nguaTren.indexOf(h); if (j >= 0) { dem[j]++; demNoi[j][e]++; } });
    }
    if (conGieo) continue; // thế cờ gốc chưa phải lúc địch đi, bỏ phần từng đội riêng
    // Từng đội riêng trên thế cờ gốc.
    for (let b = 1; b < 4; b++) {
      const e = (doiMinh + b) % 4;
      const s = choiLuot(saoChep(tt), e);
      nguaTren.forEach((h, j) => { if (s.ngua[doiMinh][h] === CHUONG) demMot[j][e]++; });
    }
  }
  return nguaTren.map((h, j) => ({ ngua: h, tong: dem[j] / soLan, noiTiep: demNoi[j].map((x) => x / soLan), motDoi: demMot[j].map((x) => x / soLan) }));
}
