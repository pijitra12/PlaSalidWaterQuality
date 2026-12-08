# ระบบวัดคุณภาพน้ำบ่อปลาสลิด

ระบบ IoT ตรวจวัดคุณภาพน้ำบ่อเลี้ยงปลาสลิด วัดค่า **pH, ORP, ความขุ่น, TDS และอุณหภูมิ** ส่งข้อมูลผ่าน 4G ขึ้น Blynk Cloud ทุก 10 นาที
มีเว็บแดชบอร์ด 4 หน้า และแจ้งเตือนเข้า LINE เมื่อค่าออกนอกเกณฑ์

## โครงสร้างโปรเจกต์

```
firmware/
  arduino_uno/   Arduino Uno อ่าน pH (A0), ORP (A2), ความขุ่น (A4) ตอบ JSON เมื่อได้รับ 'R'
  nodemcu/       NodeMCU ESP8266 อ่าน TDS + DS18B20 แล้วส่งขึ้น Blynk ผ่านโมเด็ม A7670E
*.html, style.css, *.js   หน้าเว็บ 4 หน้า (เปิดผ่าน GitHub Pages ได้)
recorded-data.js  ข้อมูลจริงที่บันทึกไว้ 6 ก.พ. – 24 มิ.ย. 2026 (19,866 รายการ) ใช้แสดงเมื่อยังไม่มีข้อมูลสด
server.js        เว็บเซิร์ฟเวอร์: ดึงข้อมูล Blynk, เก็บประวัติ, ตรวจเกณฑ์, แจ้งเตือน
line.js          ส่งข้อความผ่าน LINE Messaging API
```

| Virtual Pin | ค่า | หน่วย |
|---|---|---|
| V0 | pH | – |
| V1 | ORP | mV |
| V2 | ความขุ่น | % (100 = ขุ่นมาก) |
| V3 | TDS | ppm |
| V4 | อุณหภูมิ | °C |

## ภาพหน้าจอ

ภาพด้านล่างใช้ข้อมูลจริงที่บันทึกจากบ่อ ไอคอนทั้งหมดวาดเป็น SVG อยู่ใน `icons.js`

| แดชบอร์ด | ประวัติและกราฟ |
|---|---|
| ![แดชบอร์ด](docs/screenshots/1-dashboard.png) | ![ประวัติและกราฟ](docs/screenshots/2-history.png) |
| **การแจ้งเตือน** | **เกี่ยวกับระบบ** |
| ![การแจ้งเตือน](docs/screenshots/3-alerts.png) | ![เกี่ยวกับระบบ](docs/screenshots/4-about.png) |

ตัวอย่างข้อความแจ้งเตือนใน LINE (การ์ดรายงานคุณภาพน้ำ + สรุปปัญหา)

<img src="docs/screenshots/5-line-alert.png" width="360" alt="ตัวอย่างแจ้งเตือน LINE">

## หน้าเว็บ

1. **สถานะปัจจุบัน** (`index.html`) การ์ดรายงานคุณภาพน้ำแบบเดียวกับใน LINE: ค่าล่าสุด 5 ค่า พร้อมสถานะ ปกติ / ต่ำกว่าเกณฑ์ / สูงกว่าเกณฑ์
2. **ประวัติและกราฟ** (`history.html`) กราฟย้อนหลัง 6 ชม. ถึง 30 วัน ตารางข้อมูล และดาวน์โหลด CSV
3. **การแจ้งเตือน** (`alerts.html`) ปุ่มเปิด/ปิดการแจ้งเตือน กำหนดเกณฑ์ต่ำสุด/สูงสุด และทดสอบส่ง LINE
4. **เกี่ยวกับระบบ** (`about.html`) แผนภาพระบบ รายละเอียดเซ็นเซอร์ และสถานะเซิร์ฟเวอร์

## วิธีเปิดเว็บ

ต้องมี [Node.js](https://nodejs.org) เวอร์ชัน 18 ขึ้นไป (ดาวน์โหลดแบบ LTS) ไม่ต้องติดตั้งแพ็กเกจเพิ่ม

**Windows แบบง่าย:** ดับเบิลคลิก `start.bat` ระบบจะสร้างไฟล์ `.env` ให้ เปิดเซิร์ฟเวอร์ และเปิดเบราว์เซอร์ที่ http://localhost:3000 (เปิดหน้าต่างดำทิ้งไว้ระหว่างใช้งาน)

**หรือพิมพ์คำสั่งเอง:**

```bash
cp .env.example .env      # Windows ใช้: copy .env.example .env  แล้วแก้ค่าในไฟล์ .env
node server.js            # แล้วเปิด http://localhost:3000
```

ถ้าเปิดไฟล์ `index.html` ตรง ๆ หรือเปิดผ่าน GitHub Pages โดยไม่รันเซิร์ฟเวอร์ หน้าสถานะและหน้ากราฟจะแสดงข้อมูลจริงที่บันทึกไว้ใน `recorded-data.js` ส่วนค่าสดและการแจ้งเตือน LINE ต้องรันเซิร์ฟเวอร์

ค่าที่ระบบถือว่าเซ็นเซอร์อ่านไม่ได้ (ไม่นำมาวาดกราฟ): pH = 0, ORP ≥ 1978 mV, อุณหภูมิ ≤ -50 °C

ค่าที่ต้องใส่ใน `.env`
- `BLYNK_TOKEN` Auth Token ของอุปกรณ์ใน Blynk
- `LINE_CHANNEL_ACCESS_TOKEN` และ `LINE_TO` (ดูหัวข้อ LINE ด้านล่าง)
- `ADMIN_KEY` รหัสสำหรับบันทึกการตั้งค่าในหน้าเว็บ

เซิร์ฟเวอร์ต้องเปิดค้างไว้ตลอดเพื่อเก็บประวัติและส่งแจ้งเตือน เช่น รันบน Raspberry Pi, คอมพิวเตอร์ที่เปิดทิ้งไว้ หรือ VPS / บริการ cloud ที่รัน Node.js ได้

## เปิดหน้าเว็บผ่าน GitHub Pages

Settings > Pages > Source: **Deploy from a branch** > Branch: **main** / **(root)** > Save
รอ 1–2 นาที เว็บจะอยู่ที่ `https://<ชื่อผู้ใช้>.github.io/pla-salid-water-quality/`
GitHub Pages แสดงหน้าเว็บกับข้อมูลที่บันทึกไว้ได้ แต่ไม่รัน `server.js` ค่าสดและแจ้งเตือน LINE ต้องรันเซิร์ฟเวอร์แยก

## แจ้งเตือน LINE

**LINE Notify ปิดบริการแล้วตั้งแต่ 31 มีนาคม 2025** ไลบรารี `ArtronShop_LineNotify` จึงใช้ไม่ได้อีก
ระบบนี้ใช้ **LINE Messaging API** ส่งเป็นการ์ด "รายงานคุณภาพน้ำ" (Flex Message) พร้อมสรุปปัญหา ผ่าน LINE Official Account แทน และส่งจากเซิร์ฟเวอร์ (ไม่ส่งจากบอร์ด) เพื่อไม่เพิ่มเวลาที่บอร์ดต้องตื่นและไม่ต้องเก็บ token ไว้ในบอร์ด

1. สร้าง LINE Official Account และเปิด Messaging API ที่ [LINE Developers Console](https://developers.line.biz/console/)
2. แท็บ Messaging API กด Issue **Channel access token (long-lived)** ใส่ใน `LINE_CHANNEL_ACCESS_TOKEN`
3. เพิ่มบัญชี LINE OA เป็นเพื่อน
4. ส่งถึงคนเดียว: คัดลอก **Your user ID** (แท็บ Basic settings) ใส่ `LINE_TO`
   ส่งถึงเพื่อนทุกคนของ OA: เว้น `LINE_TO` ว่าง (ใช้ broadcast)
5. ทดสอบ: `node line.js "ทดสอบ"` หรือกดปุ่มในหน้า "ตั้งค่าแจ้งเตือน"

แพ็กเกจฟรีของ LINE OA ส่งข้อความได้จำนวนจำกัดต่อเดือน ([ดูราคา](https://developers.line.biz/en/docs/messaging-api/pricing/)) ระบบจึงไม่ส่งปัญหาเดิมซ้ำภายในเวลาที่ตั้ง (ค่าเริ่มต้น 60 นาที)

## เกณฑ์เริ่มต้นสำหรับบ่อปลาสลิด

| ค่า | ต่ำสุด | สูงสุด |
|---|---|---|
| pH | 6.5 | 8.5 |
| ORP (mV) | 100 | 500 |
| ความขุ่น (%) | – | 70 |
| TDS (ppm) | – | 1000 |
| อุณหภูมิ (°C) | 25 | 32 |

ปรับให้เหมาะกับบ่อจริงได้ที่หน้า "ตั้งค่าแจ้งเตือน"

## เฟิร์มแวร์

- คัดลอก `firmware/nodemcu/secrets.example.h` เป็น `secrets.h` แล้วใส่ APN และ Blynk token
- ไลบรารีที่ต้องติดตั้งใน Arduino IDE: ArduinoJson, TinyGSM, OneWire, DallasTemperature
- โมเด็ม A7670E ต้องตั้ง baud rate เป็น 9600

## ลิขสิทธิ์

ดู [COPYRIGHT.md](COPYRIGHT.md)
