// ส่วนที่ใช้ร่วมกันทุกหน้า: แถบเมนู, ฟอร์แมตตัวเลข, เรียก API
const PAGES = [
  ['index.html', 'สถานะปัจจุบัน', 'dropGauge'],
  ['history.html', 'ประวัติและกราฟ', 'chart'],
  ['alerts.html', 'การแจ้งเตือน', 'clockOn'],
  ['about.html', 'เกี่ยวกับระบบ', 'info'],
];

function renderHeader() {
  const here = location.pathname.split('/').pop() || 'index.html';
  const el = document.createElement('header');
  el.className = 'top';
  el.innerHTML = `<div class="wrap">
    <div class="brand">${icon('fish', 46)}<span>IoT บ่อปลาสลิด<br><small style="font-weight:400;opacity:.85">ระบบวัดคุณภาพน้ำ</small></span></div>
    <nav>${PAGES.map(([href, name, ic]) => `<a href="${href}" class="${href === here ? 'active' : ''}">${icon(ic, 26)}${name}</a>`).join('')}</nav>
  </div>`;
  document.body.prepend(el);
  const f = document.createElement('footer');
  f.textContent = '© ระบบวัดคุณภาพน้ำบ่อปลาสลิด';
  document.body.append(f);
}

async function api(path, options = {}) {
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

function fmt(key, v) {
  if (v === null || v === undefined || Number.isNaN(v)) return '–';
  if (key === 'ph') return v.toFixed(2);
  if (key === 'temp') return v.toFixed(1);
  return Math.round(v).toString();
}

function thaiTime(t) {
  return new Date(t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });
}

function timeAgo(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return 'เมื่อสักครู่';
  if (m < 60) return `${m} นาทีที่แล้ว`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} ชั่วโมงที่แล้ว`;
  return `${Math.floor(h / 24)} วันที่แล้ว`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

document.addEventListener('DOMContentLoaded', renderHeader);

// ---------- ข้อมูลเซ็นเซอร์และเกณฑ์เริ่มต้น (ใช้ได้แม้ไม่ได้เปิดเซิร์ฟเวอร์) ----------
const SENSOR_META = {
  ph:   { pin: 'v0', label: 'pH',       name: 'pH (กรด-เบส)',              unit: '',    icon: 'dropGauge' },
  orp:  { pin: 'v1', label: 'ORP',      name: 'ORP (ออกซิเดชัน-รีดักชัน)', unit: 'mV',  icon: 'orp' },
  tur:  { pin: 'v2', label: 'ความขุ่น', name: 'ความขุ่น (Turbidity)',       unit: '%',   icon: 'turbidity' },
  tds:  { pin: 'v3', label: 'TDS',      name: 'สารละลายในน้ำ (TDS)',        unit: 'ppm', icon: 'tds' },
  temp: { pin: 'v4', label: 'อุณหภูมิ', name: 'อุณหภูมิ (Temperature)',     unit: '°C',  icon: 'temp' },
};
const DEFAULT_THRESHOLDS = {
  ph: { min: 6.5, max: 8.5 }, orp: { min: 100, max: 500 }, tur: { min: null, max: 70 },
  tds: { min: null, max: 1000 }, temp: { min: 25, max: 32 },
};

// ค่าที่แปลว่าเซ็นเซอร์อ่านไม่ได้ (จากข้อมูลจริง):
// pH = 0, ORP ≥ 1978 (หัววัดไม่ได้ต่อ ค่าตันสูงสุดของสูตร), อุณหภูมิ ≤ -50 (DS18B20 ไม่ตอบ)
function isFault(key, v) {
  if (v === null || v === undefined || Number.isNaN(v)) return true;
  if (key === 'ph' && v === 0) return true;
  if (key === 'orp' && v >= 1978) return true;
  if (key === 'temp' && v <= -50) return true;
  return false;
}

// สถานะของค่าหนึ่งค่า: ok / low / high / fault
function statusOf(key, v, th) {
  if (isFault(key, v)) return 'fault';
  const t = (th || {})[key] || {};
  if (t.min != null && v < t.min) return 'low';
  if (t.max != null && v > t.max) return 'high';
  return 'ok';
}

// ข้อความแนะนำเมื่อเปิดหน้าเว็บโดยไม่ได้รันเซิร์ฟเวอร์
const SERVER_HINT = 'ยังไม่มีข้อมูลในขณะนี้ ลองใหม่อีกครั้งภายหลัง';
function friendlyError(err) {
  if (location.protocol === 'file:' || err instanceof TypeError) return SERVER_HINT;
  return err.message;
}

// ---------- ข้อมูลที่บันทึกไว้จริง (recorded-data.js) ----------
function recordedHistory() {
  const d = window.RECORDED_DATA;
  if (!d) return [];
  return d.rows.map(([s, ph, orp, tur, tds, temp]) => ({ t: d.start + s * 1000, ph, orp, tur, tds, temp }));
}
