// Âm thanh (anh Hiền yêu cầu 10/12/2026): nhạc nền khi mở giao diện (ngoài lúc đang chơi ván); trong ván không có nhạc,
// chỉ có tiếng vó ngựa mỗi bước, tiếng hí theo diễn biến cỏ, và đoạn nhạc buồn 2 giây khi sập chuồng.
// Mọi âm thanh tự tổng hợp bằng Web Audio (không dùng tệp âm thanh có bản quyền).
// Không bao giờ chờ âm thanh: chỉ phát rồi quên, lỗi thì bỏ qua, nên không ảnh hưởng tốc độ ván, đồng hồ hay hiệu ứng.

const KHOA = 'cocangua.am_thanh';

let ctx = null;
let tong = null; // âm lượng tổng (bật/tắt)
let buiTieng = null; // bộ đệm tiếng ồn dùng chung
let muonNhac = false;
let nhac = null; // { bus, hen }
const nutDs = new Set();

let bat = true;
try { bat = localStorage.getItem(KHOA) !== '0'; } catch { /* không lưu được */ }

function moCtx() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    tong = ctx.createGain();
    tong.gain.value = bat ? 1 : 0;
    tong.connect(ctx.destination);
    const n = Math.floor(ctx.sampleRate * 1.5);
    buiTieng = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buiTieng.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/** Trình duyệt chỉ cho phát âm thanh sau lần chạm/bấm đầu tiên của người chơi. */
function moKhoa() {
  try {
    moCtx();
    if (muonNhac) batDauNhac();
  } catch { /* bỏ qua */ }
}
for (const ev of ['pointerdown', 'keydown', 'touchstart']) globalThis.addEventListener?.(ev, moKhoa, { capture: true, passive: true });

const sanSang = () => bat && ctx && ctx.state === 'running';
const an = (f) => { try { if (sanSang()) f(); } catch { /* bỏ qua lỗi âm thanh */ } };

// ------------------------------------------------------------------ bật / tắt

export function dangBat() {
  return bat;
}

export function datBat(v) {
  bat = !!v;
  try { localStorage.setItem(KHOA, bat ? '1' : '0'); } catch { /* không lưu được */ }
  try {
    moCtx();
    if (tong) tong.gain.setTargetAtTime(bat ? 1 : 0, ctx.currentTime, 0.05);
    if (bat && muonNhac) batDauNhac();
    if (!bat) dungNhacNgay();
  } catch { /* bỏ qua */ }
  for (const n of nutDs) veNut(n);
}

function veNut(n) {
  n.textContent = bat ? '🔊' : '🔇';
  n.title = bat ? 'Tắt âm thanh' : 'Bật âm thanh';
  n.setAttribute('aria-label', n.title);
  n.setAttribute('aria-pressed', String(bat));
}

/** Gắn một nút bật/tắt âm thanh. */
export function ganNut(n) {
  nutDs.add(n);
  veNut(n);
  n.addEventListener('click', () => datBat(!bat));
}

// ------------------------------------------------------------------ nhạc nền

// Giai điệu ngũ cung vui, nhẹ: 2 ô nhịp lặp lại, nốt móc đơn. 0 là nghỉ.
const GIAI_DIEU = [
  72, 74, 76, 79, 76, 74, 72, 0, 69, 72, 74, 76, 74, 0, 72, 0,
  76, 79, 81, 79, 76, 74, 76, 0, 74, 72, 69, 72, 74, 0, 72, 0,
];
const BE = [48, 0, 55, 0, 45, 0, 52, 0, 41, 0, 48, 0, 43, 0, 50, 0];
const NHIP = 60 / 112 / 2; // giây mỗi nốt móc đơn
const tanSo = (m) => 440 * 2 ** ((m - 69) / 12);

function not(bus, f, t, dai, kieu, to) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = kieu;
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(to, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dai);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dai + 0.05);
}

function batDauNhac() {
  if (nhac || !sanSang()) return;
  const bus = ctx.createGain();
  bus.gain.setValueAtTime(0.0001, ctx.currentTime);
  bus.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 1.5);
  bus.connect(tong);
  let i = 0;
  let t = ctx.currentTime + 0.1;
  const xep = () => {
    try {
      while (t < ctx.currentTime + 0.6) {
        const m = GIAI_DIEU[i % GIAI_DIEU.length];
        if (m) not(bus, tanSo(m), t, NHIP * 1.6, 'triangle', 0.12);
        const b = BE[i % BE.length];
        if (b) not(bus, tanSo(b), t, NHIP * 3, 'sine', 0.14);
        i++;
        t += NHIP;
      }
    } catch { /* bỏ qua */ }
  };
  xep();
  nhac = { bus, hen: setInterval(xep, 200) };
}

function dungNhacNgay() {
  if (!nhac) return;
  clearInterval(nhac.hen);
  const { bus } = nhac;
  nhac = null;
  try {
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
    setTimeout(() => { try { bus.disconnect(); } catch { /* bỏ qua */ } }, 1200);
  } catch { /* bỏ qua */ }
}

/** Nhạc nền: bật khi mở giao diện và ngoài lúc đang chơi ván, tắt trong ván. */
export function nhacNen(muon) {
  muonNhac = !!muon;
  try {
    if (muonNhac) batDauNhac();
    else dungNhacNgay();
  } catch { /* bỏ qua */ }
}

// ------------------------------------------------------------------ tiếng trong ván

/** Tiếng vó "cộc" nhỏ cho mỗi bước ngựa. */
export function coc() {
  an(() => {
    const t = ctx.currentTime;
    const n = ctx.createBufferSource();
    n.buffer = buiTieng;
    const loc = ctx.createBiquadFilter();
    loc.type = 'bandpass';
    loc.frequency.value = 1800 + Math.random() * 400;
    loc.Q.value = 4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    n.connect(loc).connect(g).connect(tong);
    n.start(t, Math.random());
    n.stop(t + 0.07);
    const o = ctx.createOscillator();
    const g2 = ctx.createGain();
    o.frequency.setValueAtTime(260, t);
    o.frequency.exponentialRampToValueAtTime(120, t + 0.05);
    g2.gain.setValueAtTime(0.12, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g2).connect(tong);
    o.start(t);
    o.stop(t + 0.07);
  });
}

/**
 * Một tiếng hí: cao độ vọt lên rồi rung và trượt xuống, kèm hơi thở.
 * manh: hí vang mạnh (dài hơn, to hơn, rung mạnh hơn).
 */
function motTiengHi(t, manh) {
  const dai = manh ? 1.35 : 0.85;
  const dinh = manh ? 1350 : 1150;
  const to = manh ? 0.32 : 0.2;

  const ra = ctx.createGain();
  ra.gain.setValueAtTime(0.0001, t);
  ra.gain.exponentialRampToValueAtTime(to, t + 0.06);
  ra.gain.setValueAtTime(to, t + dai * 0.55);
  ra.gain.exponentialRampToValueAtTime(0.0001, t + dai);
  const loc = ctx.createBiquadFilter();
  loc.type = 'bandpass';
  loc.frequency.value = manh ? 1500 : 1300;
  loc.Q.value = 0.9;
  loc.connect(ra).connect(tong);

  // Rung (vibrato) nhanh như tiếng ngựa, mạnh dần về cuối.
  const rung = ctx.createOscillator();
  rung.frequency.setValueAtTime(manh ? 20 : 24, t);
  rung.frequency.linearRampToValueAtTime(manh ? 13 : 16, t + dai);
  const doRung = ctx.createGain();
  doRung.gain.setValueAtTime(30, t);
  doRung.gain.linearRampToValueAtTime(manh ? 170 : 110, t + dai * 0.7);

  for (const [kieu, he, am] of [['sawtooth', 1, 1], ['square', 0.5, 0.35]]) {
    const o = ctx.createOscillator();
    o.type = kieu;
    o.frequency.setValueAtTime(520 * he, t);
    o.frequency.exponentialRampToValueAtTime(dinh * he, t + 0.13);
    o.frequency.exponentialRampToValueAtTime(dinh * 0.82 * he, t + dai * 0.45);
    o.frequency.exponentialRampToValueAtTime(420 * he, t + dai);
    const g = ctx.createGain();
    g.gain.value = am;
    rung.connect(doRung).connect(o.frequency);
    o.connect(g).connect(loc);
    o.start(t);
    o.stop(t + dai + 0.05);
  }
  rung.start(t);
  rung.stop(t + dai + 0.05);

  // Hơi thở phì ở cuối tiếng hí.
  const n = ctx.createBufferSource();
  n.buffer = buiTieng;
  const locN = ctx.createBiquadFilter();
  locN.type = 'highpass';
  locN.frequency.value = 2500;
  const gN = ctx.createGain();
  const tb = t + dai * 0.75;
  gN.gain.setValueAtTime(0.0001, tb);
  gN.gain.exponentialRampToValueAtTime(manh ? 0.12 : 0.08, tb + 0.05);
  gN.gain.exponentialRampToValueAtTime(0.0001, tb + 0.35);
  n.connect(locN).connect(gN).connect(tong);
  n.start(tb, Math.random() * 0.5);
  n.stop(tb + 0.4);
}

/** Đoạn nhạc hơi buồn khoảng 2 giây khi sập chuồng. */
function nhacBuon(t) {
  const bus = ctx.createGain();
  bus.gain.value = 0.9;
  bus.connect(tong);
  const cac = [[69, 0, 0.5], [67, 0.45, 0.5], [65, 0.9, 0.5], [64, 1.35, 0.65]]; // La, Son, Fa, Mi đi xuống
  for (const [m, tre, dai] of cac) {
    not(bus, tanSo(m), t + tre, dai, 'triangle', 0.16);
    not(bus, tanSo(m - 12), t + tre, dai, 'sine', 0.08);
  }
}

/** Phát tiếng theo kiểu từ tiengHiCuaNuoc: 'mot' | 'hai' | 'manh1' | 'manh2' | 'buon'. */
export function hi(kieu) {
  if (!kieu) return;
  an(() => {
    const t = ctx.currentTime + 0.02;
    if (kieu === 'mot') motTiengHi(t, false);
    else if (kieu === 'hai') { motTiengHi(t, false); motTiengHi(t + 0.75, false); }
    else if (kieu === 'manh1') motTiengHi(t, true);
    else if (kieu === 'manh2') { motTiengHi(t, true); motTiengHi(t + 1.25, true); }
    else if (kieu === 'buon') nhacBuon(t);
  });
}
