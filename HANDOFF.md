# Hand-off — Ai-BOX Product Adoption Dashboard

สำหรับ dev ที่รับงานต่อ (อ่านไฟล์นี้ก่อน แล้วค่อยอ่าน `docs/`)

## 1. สถานะตอนส่งมอบ

| ส่วน | สถานะ |
|---|---|
| UI ทั้งหมด (list, สร้าง, แก้ไข, ตั้งค่ากล่อง, present, export, TH/EN, dark) | เสร็จ ใช้งานได้ |
| ตัวเลขในกล่อง | **Mock** — `lib/data/mock/data.ts` (ม.ค.–เม.ย. 2025 จากสไลด์เดิม) |
| การบันทึก dashboard | **localStorage** ของเบราว์เซอร์ — `lib/repositories/local-storage.ts` |
| API provider / API repository | มีโครงพร้อม (`lib/data/api/provider.ts`, `lib/repositories/api.ts`) รอ endpoint จริง |
| หน้าตั้งค่าแหล่งข้อมูลต่อ product (REST, GraphQL, CSV/Sheets, Webhook) | หน้าจอ, validation, การบันทึก เสร็จแล้ว (เก็บใน localStorage) **แต่ dashboard ยังใช้ mock ทุกกรณี** และ "ทดสอบการเชื่อมต่อ" เป็นการจำลอง (ดูหัวข้อ 8) |
| Login / สิทธิ์ผู้ใช้ | ยังไม่มี |
| Test อัตโนมัติ | ยังไม่มี (`lib/data/kpi.ts` เป็น pure function เหมาะเริ่มเขียน unit test ก่อน) |

## 2. สิ่งที่ต้องทำเพื่อต่อข้อมูลจริง (checklist)

1. **ตกลง metric id กับ backend** — รายการอยู่ใน `lib/products/ai-box.ts` (เช่น `etax.transactions`).
   id เหล่านี้ถูกเก็บใน dashboard ที่ผู้ใช้บันทึก **ห้ามเปลี่ยนชื่อ** หลังขึ้น production (ถ้าจำเป็นต้องเขียน migration)
2. **ทำ endpoint ตาม [docs/API-CONTRACT.md](docs/API-CONTRACT.md)**
   - `GET /products/:productId/metrics/:metricId/series` — รายเดือน
   - `GET /products/:productId/kpi` — ตัวเลขรวม + YoY/MoM (หรือให้ frontend คำนวณเองจาก series ก็ได้ ดูข้อ 4)
   - `GET/PUT/DELETE /dashboards` — เก็บ config dashboard
3. **เปิดใช้ API**: ตั้ง `.env.local`
   ```
   NEXT_PUBLIC_DATA_MODE=api
   NEXT_PUBLIC_DASHBOARD_STORE=api
   NEXT_PUBLIC_API_BASE_URL=/api
   ```
4. **ถ้า API ต้องใช้ secret key** ห้ามใส่ใน `NEXT_PUBLIC_*` — สร้าง route handler ใน `app/api/.../route.ts`
   ให้เรียก upstream ฝั่ง server แล้วตั้ง `NEXT_PUBLIC_API_BASE_URL=/api`
   ถ้า backend ไม่อยากคำนวณ KPI ให้ route handler เรียก series แล้วใช้ `computeKpi()` จาก `lib/data/kpi.ts`
5. **Auth**: provider ใช้ `fetch(..., { credentials: "include" })` อยู่แล้ว (cookie session).
   ถ้าใช้ Bearer token ให้เพิ่ม header ใน `getJson()` / `request()` สองไฟล์นี้ที่เดียว
6. **ย้าย dashboard จาก localStorage** (ถ้ามีคนใช้ไปแล้ว): key `aibox-adoption:dashboards:v1` เป็น JSON array ตาม schema `Dashboard`
7. ลบ product ตัวอย่าง `lib/products/sample-saas.ts` และ mock ของมัน เมื่อมี product จริงตัวที่สอง

## 3. จุดที่ dev มักต้องแก้ และไฟล์ที่เกี่ยวข้อง

| อยากทำ | แก้ที่ |
|---|---|
| เพิ่ม metric | `lib/products/<product>.ts` (+ mock ใน `lib/data/mock/data.ts`) |
| เพิ่ม product | [docs/ADD-PRODUCT.md](docs/ADD-PRODUCT.md) |
| เพิ่มชนิดกล่อง (bar, donut, table…) | [docs/ADD-WIDGET.md](docs/ADD-WIDGET.md) |
| เพิ่ม layout template | `lib/templates/index.ts` |
| เปลี่ยนสี / ฟอนต์ | `app/globals.css` (อ่าน [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) ก่อน) |
| ใส่ไอคอน | UI icon ใช้ `lucide-react`; โลโก้แบรนด์ใช้ `BrandIcon` + Simple Icons (ดูหัวข้อ 7) |
| ข้อความบนหน้าจอ | `lib/i18n/dictionaries.ts` (ต้องมีทั้ง `en` และ `th`) |
| กฎคำนวณ YoY / MoM | `lib/data/kpi.ts` |

## 4. กฎคำนวณที่ตกลงไว้ (ต้องตรงกับ backend)

- **flow metric** (ธุรกรรม, ลูกค้าใหม่) รวมหลายเดือนด้วย `sum`; **stock metric** (ลูกค้าทั้งหมด, ผู้ใช้) ใช้ `latest`
- **YoY** = ค่าช่วงที่เลือก ÷ ค่าช่วงเดียวกันปีก่อน − 1
- **MoM** = เดือนล่าสุดที่มีข้อมูล ÷ เดือนก่อนหน้า − 1
- ตัวหารเป็น 0 หรือไม่มีข้อมูล ให้ส่ง `null` (UI แสดงเป็น "–")
- KPI ที่เลือกหลาย metric = บวกกันรายเดือนก่อนแล้วค่อยรวม

## 5. ข้อจำกัดที่รู้อยู่

- Layout ที่บันทึกคือ layout เดสก์ท็อป 12 คอลัมน์ (กว้าง ≥ 1100px) เท่านั้น; แท็บเล็ต/มือถือจัดเรียงให้อัตโนมัติ
  และแก้ layout ได้เฉพาะบนจอกว้าง
- Export ใช้ html-to-image ฝั่ง client: ถ้าภายหลังใส่รูปจากโดเมนอื่น (เช่นโลโก้ลูกค้า) ต้องเปิด CORS ให้รูปนั้น ไม่งั้นรูปจะหายจากไฟล์
- Present mode ใช้ Fullscreen API; ถ้าเบราว์เซอร์ไม่อนุญาต (เช่นใน iframe) จะเป็น overlay เต็มหน้าต่างแทน
- Mock data มีถึง เม.ย. 2025 เท่านั้น ปุ่มช่วงเวลาลัดจึงอิงวันที่ 30 เม.ย. 2025 (`dataAsOf()` ใน `lib/data/index.ts`); โหมด API จะใช้วันที่จริง
- ใช้ Tailwind 4.1.18 (pin ไว้) เพราะ 4.2+ ต้องการ Node ≥ 20.19 และเครื่อง dev บางเครื่องยังเป็น 20.12

## 6. ลำดับงานแนะนำ

1. รันโปรเจ็ค ลองสร้าง/แก้/present dashboard ให้เห็นภาพ
2. ตกลง metric id + contract กับ backend
3. ทำ route handler `/api/*` (หรือชี้ไป backend ตรง) แล้วสลับ `NEXT_PUBLIC_DATA_MODE=api`
4. ทำ dashboard storage ฝั่ง backend แล้วสลับ `NEXT_PUBLIC_DASHBOARD_STORE=api`
5. ใส่ auth
6. เขียน unit test ให้ `lib/data/kpi.ts` และ e2e ง่ายๆ สำหรับ flow สร้าง dashboard

## 7. กฎเรื่องไอคอน (ตกลงไว้ ห้ามผสม)

| ใช้กับ | แหล่ง | วิธีใช้ |
|---|---|---|
| ไอคอน UI (ปุ่ม, เมนู, สถานะ, ลูกศร) | **lucide-react** | `import { Download } from "lucide-react"` |
| โลโก้แบรนด์ภายนอก (GitHub, Line, Google, แบรนด์ลูกค้า ฯลฯ) | **Simple Icons** | `import { siGithub } from "simple-icons"` แล้ว `<BrandIcon icon={siGithub} />` |
| โลโก้ Ai-BOX เอง | ไฟล์ SVG ใน `public/brand/` | `ProductLogo`, `BoxMark` (ไม่อยู่ใน Simple Icons) |

- **import ทีละชื่อเสมอ** ห้าม `import *` หรือหาไอคอนจาก slug ตอนรันไทม์ เพราะจะลากไอคอนทั้ง ~3,500 ตัวเข้า bundle
  (ทดสอบแล้ว: ใช้ 4 ไอคอนเพิ่มแค่ ~2 kB)
- แบรนด์ที่ไม่มีใน Simple Icons ให้แสดงเป็นชื่อตัวอักษรแทน ห้ามวาดเองหรือเปลี่ยนสีโลโก้
- Simple Icons เป็นแค่รูปทรงโลโก้ (CC0) แต่เครื่องหมายการค้ายังเป็นของแบรนด์นั้น
  ก่อนใส่โลโก้ลูกค้าในรายงานที่ส่งออกหรือนำเสนอ ให้เช็กแนวทางการใช้ของแบรนด์ (`icon.guidelines`)
- โลโก้ลูกค้าในสไลด์เดิม (KTC, H&M ฯลฯ) ยังไม่ได้ทำ ถ้าจะทำให้ใช้ `BrandIcon` และดูข้อจำกัดเรื่องเครื่องหมายการค้าข้างบน
- อย่าเพิ่ม icon library อื่น (react-icons, heroicons, SVG วาดเอง)

## 8. Data connections (ตั้งค่าแหล่งข้อมูลต่อ product)

ผู้จัดการเข้าหน้า `/p/{productId}/settings/data` (ปุ่ม "ข้อมูล: …" ที่หน้ารายการ dashboard) เพื่อเลือกว่าตัวเลขของ product มาจากไหน
ตั้งค่าครั้งเดียวต่อ product ทุก dashboard ของ product นั้นใช้ร่วมกัน

| วิธี | ทิศทาง | ต้องกรอก |
|---|---|---|
| Mock (ค่าเริ่มต้น) | – | ไม่ต้องกรอก |
| REST API | เราเรียกเขา | URL, method, query, headers, body, auth, ตำแหน่งตัวเลขใน JSON, ชื่อ metric ฝั่งต้นทาง |
| GraphQL | เราเรียกเขา | endpoint, query, variables, headers, auth, ตำแหน่งตัวเลข, ชื่อ metric ฝั่งต้นทาง |
| CSV / Google Sheets | เราอ่านไฟล์ | อัปโหลด CSV หรือลิงก์ชีตที่เผยแพร่เป็น CSV, คอลัมน์เดือน, คอลัมน์ของแต่ละ metric |
| Webhook | เขาส่งมาที่เรา | ชื่อ header ลายเซ็น และชื่อตัวแปร secret สำหรับเซ็น |

**ที่ตกลงไว้ (ห้ามเปลี่ยนโดยไม่ถามเจ้าของงาน)**
- ตั้งค่าต่อ product ไม่ใช่ต่อ dashboard
- **เก็บแต่ "ชื่อตัวแปร secret" เช่น `ETAX_API_KEY` ไม่เก็บค่าจริง** ฟอร์มปฏิเสธข้อความที่ไม่ใช่ชื่อตัวแปร (ตัวพิมพ์ใหญ่ ตัวเลข `_`)
  ค่าจริงตั้งใน Vercel → Environment Variables และอ่านฝั่ง server เท่านั้น ห้ามใส่ secret ในตัวแปร `NEXT_PUBLIC_*`
- เวอร์ชันนี้ dashboard ใช้ mock ทั้งหมด การตั้งค่าถูกบันทึกแต่ยังไม่ถูกนำไปเรียก API จริง

**สิ่งที่ dev ต้องทำ (รายละเอียดและโค้ดตัวอย่างอยู่ใน [docs/DATA-CONNECTIONS.md](docs/DATA-CONNECTIONS.md))**
1. เก็บ `ProductConnection` ฝั่ง backend (`GET/PUT /products/{id}/connection`) แล้วสลับ `NEXT_PUBLIC_DASHBOARD_STORE=api`
2. ทำ route handler ฝั่ง server ที่โหลดค่าตั้งไว้ → `buildRequest()` → `fetch` → `extractSeries()` (ฟังก์ชัน pure อยู่ใน `lib/connections/execute.ts` พร้อมใช้)
3. **ป้องกัน SSRF ฝั่ง server (จำเป็น):** อนุญาตเฉพาะ https และโฮสต์ใน allowlist, ปฏิเสธ IP ภายใน/loopback/169.254.169.254, ห้าม follow redirect, ตั้ง timeout และจำกัดขนาด response, ห้ามส่ง error/header ของต้นทางกลับไปที่เบราว์เซอร์
4. เปลี่ยนขั้น "ทดสอบการเชื่อมต่อ" (`lib/connections/test-connection.ts`) จากจำลองเป็นเรียก server route จริง
5. ถ้าใช้ Webhook ต้องสร้าง `POST /api/ingest/{productId}` (ตรวจลายเซ็น HMAC-SHA256 บน raw body ก่อน parse); ถ้าใช้ CSV ต้องเก็บไฟล์และ parse ฝั่ง server
6. ใส่ login และตรวจสิทธิ์ก่อนอนุญาตให้แก้การตั้งค่านี้ (มันกำหนดว่า server จะยิงไปที่ไหน)

**ข้อควรรู้เรื่องหน้าจอ**
- "ทดสอบการเชื่อมต่อ" เป็นการจำลอง: ตรวจว่ากรอกครบ, สร้าง request, แสดงตัวอย่างคำตอบที่ต้นทางควรส่งกลับ (สร้างจาก mapping เอง จึงพิสูจน์ไม่ได้ว่า mapping ตรงกับ API จริง)
- ส่วน "ลอง mapping กับคำตอบจริง" ใช้งานได้จริง: วาง JSON ที่ API ส่งกลับ ระบบลอง mapping ในเบราว์เซอร์และบอกว่าอ่านได้กี่เดือน หรือ path ผิด
- อัปโหลด CSV อ่านแค่แถวหัวคอลัมน์ในเบราว์เซอร์ ไม่เก็บไฟล์ ไม่ส่งไปไหน
