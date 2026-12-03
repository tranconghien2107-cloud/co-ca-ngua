// Kho lưu trong máy (IndexedDB): tri thức thế cờ đã phân tích, các ván đã chơi, các thế cờ đã sắp.
// Xuất được ra file JSON để đưa vào thư mục tri_thuc/ ở phiên làm việc sau (YEU_CAU.md mục 4.2).

const TEN_CSDL = 'co_ca_ngua';
const PHIEN_BAN_CSDL = 2;
const BANG = ['the_co', 'van', 'the_co_sap', 'bai_hoc']; // tri thức phân tích | ván đã chơi | thế cờ đã sắp | bài học của máy mạnh

function moCsdl() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(TEN_CSDL, PHIEN_BAN_CSDL);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('the_co')) db.createObjectStore('the_co', { keyPath: 'ma' });
      if (!db.objectStoreNames.contains('van')) db.createObjectStore('van', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('the_co_sap')) db.createObjectStore('the_co_sap', { keyPath: 'id' });
      // Mỗi lần máy mạnh suy nghĩ: thế cờ, cú gieo, cỏ kỳ vọng từng nước. Dùng để rèn máy nhanh và máy mạnh về sau.
      if (!db.objectStoreNames.contains('bai_hoc')) db.createObjectStore('bai_hoc', { keyPath: 'id' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

function yeuCau(r) {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export async function taoKho() {
  const db = await moCsdl();
  const bang = (ten, che = 'readonly') => db.transaction(ten, che).objectStore(ten);
  return {
    layTheCo: (ma) => yeuCau(bang('the_co').get(ma)),
    luuTheCo: (bg) => yeuCau(bang('the_co', 'readwrite').put(bg)),
    luuVan: (v) => yeuCau(bang('van', 'readwrite').put(v)),
    dsVan: () => yeuCau(bang('van').getAll()),
    xoaVan: (id) => yeuCau(bang('van', 'readwrite').delete(id)),
    luuTheCoSap: (x) => yeuCau(bang('the_co_sap', 'readwrite').put(x)),
    dsTheCoSap: () => yeuCau(bang('the_co_sap').getAll()),
    xoaTheCoSap: (id) => yeuCau(bang('the_co_sap', 'readwrite').delete(id)),
    luuBaiHoc: (x) => yeuCau(bang('bai_hoc', 'readwrite').put(x)),
    demBaiHoc: () => yeuCau(bang('bai_hoc').count()),
    /** Toàn bộ dữ liệu, để xuất ra file. */
    async xuat() {
      const ra = { ngay: new Date().toISOString(), nguon: 'co-ca-ngua-web' };
      for (const b of BANG) ra[b] = await yeuCau(bang(b).getAll());
      return ra;
    },
  };
}
