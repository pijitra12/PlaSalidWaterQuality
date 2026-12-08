/*
 * ระบบเว็บติดตามคุณภาพน้ำบ่อเลี้ยงปลาสลิด (Water Quality Web Server)
 * ------------------------------------------------------------------
 * - ดึงค่าล่าสุดจาก Blynk Cloud (v0=pH, v1=ORP, v2=ความขุ่น %, v3=TDS ppm, v4=อุณหภูมิ °C)
 * - เก็บประวัติลงไฟล์ data/history.json
 * - ตรวจค่าเกณฑ์ แล้วแจ้งเตือนผ่าน LINE Messaging API
 * - ให้บริการหน้าเว็บ (ไฟล์ .html/.css/.js ในโฟลเดอร์หลัก)
 *
 * ใช้ Node.js 18 ขึ้นไป ไม่ต้องติดตั้งแพ็กเกจเพิ่ม  รันด้วย:  node server.js
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { sendLineMessage, sendReportCard } = require('./line');

// ---------- โหลดค่าจากไฟล์ .env ----------
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv(path.join(__dirname, '.env'));

const CONFIG = {
  port: Number(process.env.PORT || 3000),
  blynkServer: process.env.BLYNK_SERVER || 'blynk.cloud',
  blynkToken: process.env.BLYNK_TOKEN || '',
  pollMinutes: Number(process.env.POLL_MINUTES || 5),
  adminKey: process.env.ADMIN_KEY || '',
  historyDays: Number(process.env.HISTORY_DAYS || 30),
  pondName: process.env.POND_NAME || 'บ่อปลาสลิด',
};

const DATA_DIR = path.join(__dirname, 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
// หน้าเว็บอยู่ที่โฟลเดอร์หลักของโปรเจกต์ (ใช้กับ GitHub Pages ได้ด้วย)
const PUBLIC_DIR = __dirname;
// ไฟล์/โฟลเดอร์ที่ห้ามเปิดผ่านเว็บ (โค้ดฝั่งเซิร์ฟเวอร์, ข้อมูล, ค่าลับ)
const BLOCKED = new Set(['server.js', 'line.js', 'package.json', 'data', 'firmware', 'node_modules', 'start.bat']);
const SERVE_EXT = new Set(['.html', '.css', '.js', '.png', '.jpg', '.svg', '.ico']);
fs.mkdirSync(DATA_DIR, { recursive: true });

// ---------- ค่าเกณฑ์เริ่มต้น (เหมาะกับบ่อปลาสลิด ปรับได้ที่หน้า "ตั้งค่าแจ้งเตือน") ----------
const DEFAULT_SETTINGS = {
  alertsEnabled: true,
  cooldownMinutes: 60, // แจ้งเตือนเรื่องเดิมซ้ำได้ไม่ถี่กว่านี้
  thresholds: {
    ph:   { min: 6.5, max: 8.5 },
    orp:  { min: 100, max: 500 },
    tur:  { min: null, max: 70 },
    tds:  { min: null, max: 1000 },
    temp: { min: 25, max: 32 },
  },
};

const SENSORS = {
  ph:   { pin: 'v0', label: 'pH',       name: 'pH (กรด-เบส)',               unit: '',    icon: 'dropGauge' },
  orp:  { pin: 'v1', label: 'ORP',      name: 'ORP (ออกซิเดชัน-รีดักชัน)',  unit: 'mV',  icon: 'orp' },
  tur:  { pin: 'v2', label: 'ความขุ่น', name: 'ความขุ่น (Turbidity)',        unit: '%',   icon: 'turbidity' },
  tds:  { pin: 'v3', label: 'TDS',      name: 'สารละลายในน้ำ (TDS)',         unit: 'ppm', icon: 'tds' },
  temp: { pin: 'v4', label: 'อุณหภูมิ', name: 'อุณหภูมิ (Temperature)',      unit: '°C',  icon: 'temp' },
};

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJson(file, data) {
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
  fs.renameSync(tmp, file);
}

let history = readJson(HISTORY_FILE, []);
let settings = { ...DEFAULT_SETTINGS, ...readJson(SETTINGS_FILE, {}) };
settings.thresholds = { ...DEFAULT_SETTINGS.thresholds, ...(settings.thresholds || {}) };
const lastAlertAt = {}; // key -> timestamp
let lastPoll = { at: null, ok: false, error: null };

// ---------- ค่าที่บอร์ดส่งมาเมื่อเซ็นเซอร์ผิดปกติ ----------
// Arduino ส่ง pH = 0 เมื่ออ่านค่าไม่ได้, DS18B20 ส่ง -999 (Blynk ตัดเหลือ -55) เมื่อไม่ได้ต่อสาย
function sensorFault(key, v) {
  if (v === null || v === undefined || Number.isNaN(v)) return true;
  if (key === 'ph' && v === 0) return true;
  if (key === 'orp' && v >= 1978) return true;   // หัววัด ORP ไม่ได้ต่อ ค่าตันที่สูงสุดของสูตร
  if (key === 'temp' && v <= -50) return true;   // DS18B20 ไม่ตอบ
  return false;
}

// ---------- ดึงข้อมูลจาก Blynk ----------
async function fetchBlynk() {
  if (!CONFIG.blynkToken) throw new Error('ยังไม่ได้ตั้งค่า BLYNK_TOKEN ในไฟล์ .env');
  const pins = Object.values(SENSORS).map(s => s.pin).join('&');
  const url = `https://${CONFIG.blynkServer}/external/api/get?token=${encodeURIComponent(CONFIG.blynkToken)}&${pins}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Blynk ตอบกลับ ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const reading = { t: Date.now() };
  for (const [key, s] of Object.entries(SENSORS)) {
    const v = parseFloat(json[s.pin]);
    reading[key] = Number.isFinite(v) ? v : null;
  }
  return reading;
}

function sameValues(a, b) {
  return a && b && Object.keys(SENSORS).every(k => a[k] === b[k]);
}

async function poll() {
  try {
    const reading = await fetchBlynk();
    lastPoll = { at: Date.now(), ok: true, error: null };
    const prev = history[history.length - 1];
    // บอร์ดส่งข้อมูลทุก 10 นาที ถ้าค่าเหมือนเดิมทุกตัวแปลว่ายังไม่มีข้อมูลใหม่ ไม่ต้องบันทึกซ้ำ
    if (!sameValues(prev, reading)) {
      history.push(reading);
      const cutoff = Date.now() - CONFIG.historyDays * 86400e3;
      history = history.filter(r => r.t >= cutoff);
      writeJson(HISTORY_FILE, history);
      await checkAlerts(reading);
    }
  } catch (err) {
    lastPoll = { at: Date.now(), ok: false, error: err.message };
    console.error('[poll]', err.message);
  }
}

// ---------- ตรวจเกณฑ์และแจ้งเตือน LINE ----------
function evaluate(reading) {
  const problems = [];
  for (const [key, s] of Object.entries(SENSORS)) {
    const v = reading[key];
    const th = settings.thresholds[key] || {};
    if (sensorFault(key, v)) { problems.push({ key: `${key}:fault`, text: `⚠️ ${s.label}: อ่านค่าเซ็นเซอร์ไม่ได้ ตรวจสอบสายหรือหัววัด` }); continue; }
    if (th.min !== null && th.min !== undefined && v < th.min)
      problems.push({ key: `${key}:low`, text: `🔻 ${s.label} ต่ำเกินไป: ${v}${s.unit ? " " + s.unit : ""} (ต่ำสุดที่ตั้งไว้ ${th.min})` });
    if (th.max !== null && th.max !== undefined && v > th.max)
      problems.push({ key: `${key}:high`, text: `🔺 ${s.label} สูงเกินไป: ${v}${s.unit ? " " + s.unit : ""} (สูงสุดที่ตั้งไว้ ${th.max})` });
  }
  return problems;
}

function statusOf(key, reading) {
  const v = reading[key], th = settings.thresholds[key] || {};
  if (sensorFault(key, v)) return 'fault';
  if (th.min != null && v < th.min) return 'low';
  if (th.max != null && v > th.max) return 'high';
  return 'ok';
}

function fmtValue(key, v) {
  if (key === 'ph') return v.toFixed(2);
  if (key === 'temp') return v.toFixed(1);
  return String(Math.round(v));
}

function reportCard(reading) {
  const d = new Date(reading.t);
  const time = d.toLocaleString('en-GB', { timeZone: 'Asia/Bangkok', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).replace(',', '');
  return {
    title: `รายงานคุณภาพน้ำ · ${CONFIG.pondName}`,
    time,
    alertsOn: settings.alertsEnabled,
    rows: Object.entries(SENSORS).map(([key, s]) => {
      const st = statusOf(key, reading);
      return { name: s.name, status: st, value: st === 'fault' ? '–' : `${fmtValue(key, reading[key])}${s.unit ? ' ' + s.unit : ''}` };
    }),
  };
}

async function checkAlerts(reading) {
  if (!settings.alertsEnabled) return;
  const now = Date.now();
  const cooldown = settings.cooldownMinutes * 60e3;
  const fresh = evaluate(reading).filter(p => !lastAlertAt[p.key] || now - lastAlertAt[p.key] > cooldown);
  if (!fresh.length) return;
  const text = `🐟 แจ้งเตือนคุณภาพน้ำ ${CONFIG.pondName}\n${fresh.map(p => p.text).join('\n')}`;
  try {
    // ส่งการ์ดรายงานคุณภาพน้ำ + ข้อความสรุปปัญหา
    await sendReportCard(reportCard(reading), text, text);
    fresh.forEach(p => { lastAlertAt[p.key] = now; });
    console.log('[line] ส่งแจ้งเตือนแล้ว', fresh.map(p => p.key).join(', '));
  } catch (err) {
    console.error('[line]', err.message);
  }
}

// ---------- HTTP server ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}

function isAdmin(req) {
  if (!CONFIG.adminKey) return false;
  const given = Buffer.from(String(req.headers['x-admin-key'] || ''));
  const want = Buffer.from(CONFIG.adminKey);
  return given.length === want.length && crypto.timingSafeEqual(given, want);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', c => { data += c; if (data.length > 1e5) req.destroy(); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

function cleanThresholds(input) {
  const out = {};
  for (const key of Object.keys(SENSORS)) {
    const src = (input || {})[key] || {};
    const num = v => (v === '' || v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
    out[key] = { min: num(src.min), max: num(src.max) };
  }
  return out;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/latest' && req.method === 'GET') {
      const latest = history[history.length - 1] || null;
      return send(res, 200, {
        pondName: CONFIG.pondName, latest, sensors: SENSORS, thresholds: settings.thresholds, alertsEnabled: settings.alertsEnabled,
        problems: latest ? evaluate(latest).map(p => p.key) : [], lastPoll, pollMinutes: CONFIG.pollMinutes,
      });
    }
    if (url.pathname === '/api/history' && req.method === 'GET') {
      const hours = Math.min(Math.max(Number(url.searchParams.get('hours')) || 24, 1), CONFIG.historyDays * 24);
      const cutoff = Date.now() - hours * 3600e3;
      return send(res, 200, { sensors: SENSORS, thresholds: settings.thresholds, data: history.filter(r => r.t >= cutoff) });
    }
    if (url.pathname === '/api/history.csv' && req.method === 'GET') {
      const rows = ['เวลา,pH,ORP (mV),ความขุ่น (%),TDS (ppm),อุณหภูมิ (°C)'];
      for (const r of history) rows.push([new Date(r.t).toISOString(), r.ph, r.orp, r.tur, r.tds, r.temp].join(','));
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="water-history.csv"' });
      return res.end('﻿' + rows.join('\n'));
    }
    if (url.pathname === '/api/settings' && req.method === 'GET') {
      return send(res, 200, { ...settings, adminConfigured: Boolean(CONFIG.adminKey) });
    }
    if (url.pathname === '/api/settings' && req.method === 'POST') {
      if (!isAdmin(req)) return send(res, 401, { error: 'รหัสผู้ดูแลไม่ถูกต้อง' });
      const body = await readBody(req);
      settings = {
        alertsEnabled: Boolean(body.alertsEnabled),
        cooldownMinutes: Math.min(Math.max(Number(body.cooldownMinutes) || 60, 5), 1440),
        thresholds: cleanThresholds(body.thresholds),
      };
      writeJson(SETTINGS_FILE, settings);
      return send(res, 200, { ok: true, settings });
    }
    if (url.pathname === '/api/test-line' && req.method === 'POST') {
      if (!isAdmin(req)) return send(res, 401, { error: 'รหัสผู้ดูแลไม่ถูกต้อง' });
      const latest = history[history.length - 1];
      if (latest) await sendReportCard(reportCard(latest), `ทดสอบ: รายงานคุณภาพน้ำ ${CONFIG.pondName}`);
      else await sendLineMessage(`✅ ทดสอบการแจ้งเตือนจากระบบวัดคุณภาพน้ำ ${CONFIG.pondName}\nถ้าเห็นข้อความนี้ แปลว่าตั้งค่า LINE สำเร็จแล้ว`);
      return send(res, 200, { ok: true });
    }
    if (url.pathname === '/api/poll-now' && req.method === 'POST') {
      if (!isAdmin(req)) return send(res, 401, { error: 'รหัสผู้ดูแลไม่ถูกต้อง' });
      await poll();
      return send(res, 200, { ok: lastPoll.ok, lastPoll });
    }

    // ไฟล์หน้าเว็บ
    if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
    let file = url.pathname === '/' ? '/index.html' : url.pathname;
    const full = path.normalize(path.join(PUBLIC_DIR, file));
    const parts = path.relative(PUBLIC_DIR, full).split(path.sep);
    if (!full.startsWith(PUBLIC_DIR + path.sep) || parts.some(p => p.startsWith('.')) || BLOCKED.has(parts[0]) || !SERVE_EXT.has(path.extname(full)))
      return send(res, 404, 'ไม่พบหน้านี้', 'text/plain; charset=utf-8');
    fs.readFile(full, (err, buf) => {
      if (err) return send(res, 404, 'ไม่พบหน้านี้', 'text/plain; charset=utf-8');
      send(res, 200, buf, MIME[path.extname(full)] || 'application/octet-stream');
    });
  } catch (err) {
    send(res, 500, { error: err.message });
  }
});

server.listen(CONFIG.port, () => {
  console.log(`เปิดเว็บที่ http://localhost:${CONFIG.port}`);
  if (!CONFIG.adminKey) console.warn('คำเตือน: ยังไม่ได้ตั้ง ADMIN_KEY หน้า "ตั้งค่าแจ้งเตือน" จะบันทึกไม่ได้');
  poll();
  setInterval(poll, CONFIG.pollMinutes * 60e3);
});

module.exports = { evaluate, sensorFault, cleanThresholds };
