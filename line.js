/*
 * ส่งข้อความแจ้งเตือนผ่าน LINE Messaging API
 * ------------------------------------------------------------------
 * หมายเหตุ: LINE Notify ปิดบริการไปแล้วเมื่อ 31 มี.ค. 2025
 * ไลบรารี ArtronShop_LineNotify จึงใช้งานไม่ได้อีก โค้ดนี้ใช้ Messaging API แทน
 *
 * ตั้งค่าในไฟล์ .env
 *   LINE_CHANNEL_ACCESS_TOKEN = Channel access token (long-lived) ของ LINE Official Account
 *   LINE_TO                   = User ID (ขึ้นต้นด้วย U...) หรือ Group ID (C...) ที่จะรับข้อความ
 *                               ถ้าเว้นว่าง จะส่งแบบ broadcast ถึงทุกคนที่เป็นเพื่อนกับบัญชี LINE OA
 */
'use strict';

const LINE_API = 'https://api.line.me/v2/bot/message';

// ส่งข้อความ (array ของ message object ตามรูปแบบ LINE) ไปยัง LINE_TO หรือ broadcast
async function sendLine(messages) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token) throw new Error('ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN ในไฟล์ .env');

  const to = (process.env.LINE_TO || '').trim();
  const endpoint = to ? `${LINE_API}/push` : `${LINE_API}/broadcast`;
  const body = { messages };
  if (to) body.to = to;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`LINE ตอบกลับ ${res.status}: ${detail.slice(0, 300)}`);
  }
  return true;
}

// ข้อความตัวอักษรธรรมดา
function sendLineMessage(text) {
  return sendLine([{ type: 'text', text: text.slice(0, 5000) }]);
}

// การ์ด "รายงานคุณภาพน้ำ" แบบ Flex Message
// rows = [{ name, value, status: 'ok' | 'low' | 'high' | 'fault' }]
const STATUS = {
  ok:    { text: 'ปกติ',            color: '#1DB446' },
  low:   { text: 'ต่ำกว่าเกณฑ์',     color: '#E6A100' },
  high:  { text: 'สูงกว่าเกณฑ์',     color: '#E6A100' },
  fault: { text: 'เซ็นเซอร์ผิดปกติ', color: '#E53935' },
};

function buildReportCard({ title = 'รายงานคุณภาพน้ำ', time, alertsOn = true, rows }) {
  const items = [];
  rows.forEach((r, i) => {
    const st = STATUS[r.status] || STATUS.ok;
    if (i) items.push({ type: 'separator', margin: 'md' });
    items.push({
      type: 'box', layout: 'vertical', margin: 'md', contents: [
        { type: 'text', text: r.name, size: 'sm', color: '#555555', weight: 'bold' },
        { type: 'box', layout: 'horizontal', contents: [
          { type: 'text', text: r.value, size: 'xl', weight: 'bold', color: '#111111', flex: 3 },
          { type: 'text', text: st.text, size: 'sm', color: st.color, align: 'end', gravity: 'bottom', flex: 2 },
        ] },
      ],
    });
  });
  return {
    type: 'bubble',
    size: 'mega',
    header: {
      type: 'box', layout: 'vertical', backgroundColor: '#1A8FD6', paddingAll: '16px', contents: [
        { type: 'text', text: title, color: '#FFFFFF', weight: 'bold', size: 'lg' },
        { type: 'box', layout: 'horizontal', margin: 'sm', contents: [
          { type: 'text', text: `อัปเดตล่าสุดเมื่อ ${time} น.`, color: '#E3F2FD', size: 'xs', flex: 3 },
          { type: 'text', text: `แจ้งเตือน: ${alertsOn ? 'ON' : 'OFF'}`, color: '#E3F2FD', size: 'xs', align: 'end', flex: 2 },
        ] },
      ],
    },
    body: { type: 'box', layout: 'vertical', contents: items },
  };
}

// ส่งการ์ด (และข้อความสรุปต่อท้ายถ้ามี) ในคำขอเดียว
// LINE นับโควตาตามจำนวนผู้รับต่อคำขอ ไม่ใช่ตามจำนวนกล่องข้อความ
function sendReportCard(card, altText, extraText) {
  const messages = [{ type: 'flex', altText: altText.slice(0, 400), contents: buildReportCard(card) }];
  if (extraText) messages.push({ type: 'text', text: extraText.slice(0, 5000) });
  return sendLine(messages);
}

module.exports = { sendLine, sendLineMessage, sendReportCard, buildReportCard };

// ทดสอบจาก command line:  node line.js "ข้อความทดสอบ"
if (require.main === module) {
  const fs = require('fs');
  const path = require('path');
  const envFile = path.join(__dirname, '.env');
  if (fs.existsSync(envFile)) {
    for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  sendLineMessage(process.argv[2] || 'ทดสอบแจ้งเตือนจากระบบวัดคุณภาพน้ำบ่อปลาสลิด 🐟')
    .then(() => console.log('ส่งสำเร็จ'))
    .catch(err => { console.error(err.message); process.exit(1); });
}
