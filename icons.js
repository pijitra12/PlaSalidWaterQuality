// ชุดไอคอน SVG ของระบบ (วาดขึ้นใหม่) โทนฟ้า-น้ำเงิน เส้นขอบกรมท่า
const INK = '#16365c';
const ICONS = {
  // หยดน้ำ + เกจวัด (สถานะปัจจุบัน / pH)
  dropGauge: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="44" cy="90" rx="22" ry="3" fill="#d6e4ef" stroke="none"/>
    <path d="M44 8C34 24 16 42 16 60a28 28 0 0 0 56 0C72 42 54 24 44 8z" fill="#7cc4ef"/>
    <path d="M18.5 62c7-5 12 5 19 0s12-5 19 0 10 3 13-1A28 28 0 0 1 18.5 62z" fill="#2f86c9"/>
    <path d="M22 72c6-4 10 4 16 0s10-4 16 0 8 2 12-1" stroke="#fff" stroke-width="3"/>
    <path d="M30 38c-3 5-5 10-5 14" stroke="#fff" stroke-width="4" opacity=".85"/>
    <circle cx="70" cy="30" r="16" fill="#fff"/>
    <path d="M59 34a11 11 0 0 1 22 0" stroke="#3fb68b" stroke-width="4"/>
    <path d="M70 34l6-8"/><circle cx="70" cy="34" r="2.5" fill="${INK}"/>
  </svg>`,
  // ORP: หยดน้ำ + สายฟ้า
  orp: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M42 10C32 26 16 42 16 60a26 26 0 0 0 52 0C68 42 52 26 42 10z" fill="#a9d8f5"/>
    <path d="M30 40c-3 5-4 9-4 13" stroke="#fff" stroke-width="4"/>
    <circle cx="68" cy="66" r="18" fill="#ffe082"/>
    <path d="M71 52l-9 15h8l-3 13 10-17h-8z" fill="#f5a623"/>
  </svg>`,
  // ความขุ่น: แก้วน้ำขุ่น
  turbidity: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M22 16h52l-6 66a6 6 0 0 1-6 5H34a6 6 0 0 1-6-5z" fill="#eef6fb"/>
    <path d="M25 42c8-4 14 4 23 0s15-4 23 0l-3.5 40a6 6 0 0 1-6 5H34a6 6 0 0 1-6-5z" fill="#b9a27a"/>
    <circle cx="40" cy="58" r="3" fill="#7a6545" stroke="none"/><circle cx="55" cy="66" r="4" fill="#7a6545" stroke="none"/>
    <circle cx="46" cy="75" r="2.5" fill="#7a6545" stroke="none"/><circle cx="60" cy="52" r="2" fill="#7a6545" stroke="none"/>
    <path d="M32 24v10" stroke="#fff" stroke-width="4"/>
  </svg>`,
  // TDS: บีกเกอร์ + อนุภาค
  tds: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M36 12h24M40 12v24L18 76a8 8 0 0 0 7 12h46a8 8 0 0 0 7-12L56 36V12" fill="#eef6fb"/>
    <path d="M28 58h40l10 18a8 8 0 0 1-7 12H25a8 8 0 0 1-7-12z" fill="#5fb3e6"/>
    <circle cx="38" cy="72" r="4" fill="#fff"/><circle cx="54" cy="66" r="3" fill="#fff"/><circle cx="60" cy="78" r="4.5" fill="#fff"/>
    <path d="M44 22h8M44 30h6"/>
  </svg>`,
  // เทอร์โมมิเตอร์
  temp: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M38 58V18a10 10 0 0 1 20 0v40a18 18 0 1 1-20 0z" fill="#fff"/>
    <circle cx="48" cy="72" r="11" fill="#ef5b5b"/>
    <path d="M48 62V30" stroke="#ef5b5b" stroke-width="7"/>
    <path d="M64 24h10M64 36h7M64 48h10"/>
  </svg>`,
  // นาฬิกา + ลูกศรขึ้น (เปิดการแจ้งเตือน)
  clockOn: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <circle cx="44" cy="50" r="34" fill="#3d8fc6"/><circle cx="44" cy="50" r="26" fill="#fff"/>
    <path d="M44 30v4M44 66v4M24 50h4M60 50h4" stroke-width="3"/>
    <path d="M44 50l-9-7M44 50l14-12" stroke-width="4"/><path d="M44 50l-12 14" stroke="#3fb68b" stroke-width="2.5"/>
    <circle cx="44" cy="50" r="3" fill="${INK}"/>
    <path d="M78 86V50h-8l14-16 14 16h-8v36z" transform="translate(-10 0)" fill="#3fb68b"/>
  </svg>`,
  // นาฬิกา + กากบาท (ปิดการแจ้งเตือน)
  clockOff: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <circle cx="44" cy="48" r="34" fill="#4fae9b"/><circle cx="44" cy="48" r="26" fill="#fff"/>
    <path d="M44 28v4M44 64v4M24 48h4M60 48h4" stroke-width="3"/>
    <path d="M44 48V32M44 48l-8 8" stroke-width="4"/><circle cx="44" cy="48" r="3" fill="${INK}"/>
    <circle cx="72" cy="74" r="14" fill="${INK}"/><path d="M66 68l12 12M78 68L66 80" stroke="#fff" stroke-width="4"/>
  </svg>`,
  // ปลาสลิด (ลำตัวแบน มีลายพาดขวาง)
  fish: `<svg viewBox="0 0 120 72" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 36c10-18 32-26 54-24 12 1 22 7 30 14l16-12-4 22 4 22-16-12c-8 7-18 13-30 14-22 2-44-6-54-24z" fill="#8fb3a0"/>
    <path d="M40 16c4 12 4 28 0 40M52 13c4 14 4 32 0 46M64 13c3 14 3 32 0 46M76 17c2 12 2 26 0 38" stroke="#4f7565" stroke-width="3"/>
    <path d="M44 52c8 10 22 12 30 8" fill="#c9dccf"/>
    <circle cx="24" cy="32" r="4" fill="#fff"/><circle cx="24" cy="32" r="1.8" fill="${INK}" stroke="none"/>
    <path d="M30 48c10 8 20 14 26 22" stroke-width="2.5"/>
  </svg>`,
  chart: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <rect x="12" y="14" width="72" height="66" rx="10" fill="#fff"/>
    <path d="M22 66l16-18 12 10 22-26" stroke="#2f86c9" stroke-width="5"/>
    <circle cx="72" cy="32" r="5" fill="#3fb68b"/><path d="M22 74h52"/>
  </svg>`,
  info: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <rect x="16" y="20" width="64" height="48" rx="8" fill="#eef6fb"/>
    <path d="M28 68l-6 12h52l-6-12" fill="#cfe3f1"/>
    <circle cx="36" cy="44" r="7" fill="#7cc4ef"/><path d="M50 38h18M50 50h12"/>
  </svg>`,
  line: `<svg viewBox="0 0 96 96" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M48 14c-22 0-38 13-38 30 0 15 12 26 30 29l-2 11 14-10c19-2 34-14 34-30 0-17-16-30-38-30z" fill="#4cc764"/>
    <path d="M28 36v14h8M42 36v14M50 50V36l10 14V36M74 36h-8v14h8M66 43h7" stroke="#fff" stroke-width="3.5"/>
  </svg>`,
};

// ภาพประกอบบ่อปลา: ผิวน้ำ ต้นบัว ปลาสลิด 2 ตัว และหัววัด
const POND_SCENE = `<svg viewBox="0 0 520 220" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <defs><linearGradient id="pw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fc1ea"/><stop offset="1" stop-color="#2b7fc0"/></linearGradient></defs>
  <path d="M10 70c40-12 70 12 110 0s70-12 110 0 70 12 110 0 70-12 110 0 50 8 60 4v136a10 10 0 0 1-10 10H20a10 10 0 0 1-10-10z" fill="url(#pw)"/>
  <path d="M30 96c20-6 30 6 50 0M380 110c20-6 30 6 50 0M200 186c20-6 30 6 50 0" stroke="#fff" opacity=".7"/>
  <g transform="translate(70 110) scale(.9)">${'FISH'}</g>
  <g transform="translate(250 140) scale(.6) scale(-1 1) translate(-120 0)">${'FISH'}</g>
  <path d="M430 70V20" stroke-width="4"/><rect x="414" y="4" width="32" height="22" rx="5" fill="#fff"/><path d="M420 15h20" stroke="#3fb68b" stroke-width="4"/>
  <path d="M430 70v40" stroke-width="4" stroke-dasharray="2 8"/><rect x="424" y="110" width="12" height="26" rx="5" fill="#e6eef5"/>
  <ellipse cx="150" cy="66" rx="30" ry="8" fill="#4caf7a"/><path d="M150 66l12-6" stroke="#2f7d55"/>
  <path d="M330 64c0-14 10-22 10-22s10 8 10 22" fill="#f5a3c1"/><path d="M340 64c-6-10-2-20-2-20M340 64c6-10 2-20 2-20" stroke-width="2"/>
  <ellipse cx="340" cy="68" rx="24" ry="6" fill="#4caf7a"/>
</svg>`;

function icon(name, size = 48) {
  return `<span class="ico" style="width:${size}px;height:${size}px">${ICONS[name] || ''}</span>`;
}
function pondScene() {
  const fishInner = ICONS.fish.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return POND_SCENE.split("FISH").join(fishInner);
}
