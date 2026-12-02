# Hand-off — Ai-BOX Product Adoption Dashboard

สำหรับ dev ที่รับงานต่อ (อ่านไฟล์นี้ก่อน แล้วค่อยอ่าน `docs/`)

## 1. สถานะตอนส่งมอบ

| ส่วน | สถานะ |
|---|---|
| UI ทั้งหมด (list, สร้าง, แก้ไข, ตั้งค่ากล่อง, present, export, TH/EN, dark) | เสร็จ ใช้งานได้ |
| ตัวเลขในกล่อง | **Mock** — `lib/data/mock/data.ts` ค่าจริงจากสไลด์เดิม ม.ค.–เม.ย. 2025 ส่วนที่เหลือ (ปี 2024 และตั้งแต่ พ.ค. 2025 ถึงเดือนปัจจุบัน) สร้างให้อัตโนมัติ ค่าเดิมทุกครั้ง |
| การบันทึก dashboard | **localStorage** ของเบราว์เซอร์ — `lib/repositories/local-storage.ts` |
| API provider / API repository | มีโครงพร้อม (`lib/data/api/provider.ts`, `lib/repositories/api.ts`) รอ endpoint จริง |
| หน้าตั้งค่าแหล่งข้อมูลต่อ product (Mock, REST, Excel Online ผ่าน Microsoft SSO) | หน้าจอ, validation, การบันทึก เสร็จแล้ว (เก็บใน localStorage) **แต่ dashboard ยังใช้ mock ทุกกรณี** และ "ทดสอบการเชื่อมต่อ" เป็นการจำลอง (ดูหัวข้อ 8) |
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
| แก้คู่มือ `/docs` (เมนู Docs) และแผนภาพ user flow | `lib/docs/content.ts` (ข้อความ th/en), `components/docs/flow-diagrams.tsx` (แผนภาพ) แก้พร้อมกับหน้าจอที่เปลี่ยน |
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
- Mock data ต่อเนื่องถึงเดือนปัจจุบันเสมอ: ตัวเลขหลัง เม.ย. 2025 เป็นค่าสุ่มแบบ seeded (ชุดเดิมทุกครั้งที่โหลด) ตามกฎของแต่ละ metric ใน `RULES` ของ `lib/data/mock/data.ts` ไม่ใช่ข้อมูลจริง ปุ่มช่วงเวลาลัดและช่วงเริ่มต้นของ dashboard ใหม่อิงวันที่วันนี้ (`dataAsOf()`)
- dashboard ที่ผู้ใช้บันทึกไว้แล้วเก็บช่วงวันที่และข้อความหัวกล่องเดิมไว้ จะไม่เปลี่ยนตาม mock ใหม่ (ปรับช่วงได้ที่ปุ่มวันที่ หรือสร้าง dashboard ใหม่จาก template)
- ใช้ Tailwind 4.1.18 (pin ไว้) เพราะ 4.2+ ต้องการ Node ≥ 20.19 และเครื่อง dev บางเครื่องยังเป็น 20.12
- ตัวควบคุม Base UI ใน `AppHeader` (เลือก product, ปุ่มสลับธีม) ใช้ `id` คงที่ (`product-switcher`, `theme-toggle`) เพราะ id อัตโนมัติ (`useId`) ฝั่ง server/client ไม่ตรงกันใน dev แล้วขึ้น hydration warning ("Issues" ใน Next dev overlay) ถ้าเพิ่ม Select/Tooltip trigger ใน header หรือส่วนที่ render ฝั่ง server ให้ใส่ `id` เองด้วย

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

## 8. Data connections (การเชื่อมต่อ) และ Metrics (ตัวชี้วัด)

สองหน้า สองหน้าที่ ในกลุ่มแท็บตั้งค่า workspace:

- **แหล่งข้อมูล** (`/p/{productId}/settings/data`, ปุ่ม "แหล่งข้อมูล" ที่หน้ารายการ dashboard): **เชื่อมต่ออย่างเดียว** ตั้งค่าได้ทั้ง REST API และ Excel Online พร้อมกัน แต่ละใบแสดงว่า "ตั้งค่าแล้ว/ยังไม่ได้ตั้งค่า" และมีกี่ตัวชี้วัดใช้อ่านอยู่
- **ตัวชี้วัด** (`/p/{productId}/settings/metrics`, แท็บ "ตัวชี้วัด"): **จะอ่านอะไร** สร้าง/แก้/ลบตัวชี้วัด และสร้าง/เปลี่ยนชื่อ/ลบกลุ่ม (ใช้ได้กับ product ที่มากับแอปด้วย โค้ดเป็นแค่ชุดเริ่มต้น พอมีการแก้จะบันทึกชุดใหม่แยกจากโค้ด)

| วิธีเชื่อมต่อ | รายละเอียด |
|---|---|
| REST API | URL, method, query, headers, body, auth (เก็บเฉพาะชื่อตัวแปร secret) ใช้ `{metric}` ใน request ได้ |
| Excel Online | ไฟล์บน OneDrive/SharePoint **ต้องเข้าสู่ระบบด้วย Microsoft และอนุญาตให้อ่านไฟล์** (Files.Read, read-only) แล้ววางลิงก์ไฟล์ |

**ตัวชี้วัดแต่ละตัว** บอกแหล่งของตัวเลข (`source`): ตัวเลขตัวอย่างที่มากับแอป · API (เลือกว่าแถวข้อมูลอยู่ที่ไหน ช่องเดือน และช่องตัวเลข) · Excel Online (เลือก sheet คอลัมน์เดือน และคอลัมน์ตัวเลข) เลือกได้ **มากกว่า 1 คอลัมน์/ช่อง** แล้วเลือกวิธีรวม: บวก, ลบ (ตัวแรกลบที่เหลือ), เฉลี่ย, ร้อยละ (ตัวแรก ÷ ตัวที่สอง × 100) ตัวเลือกทั้งหมดมาจากรายการที่อ่านได้จากไฟล์/คำตอบตัวอย่าง ไม่ต้องพิมพ์ ปุ่ม **ทดสอบ** อธิบายเป็นภาษาคน (เจอ sheet ไหม เจอคอลัมน์ไหม อ่านได้กี่เดือน เดือนล่าสุดได้เท่าไร และตารางแต่ละคอลัมน์ → ผลลัพธ์) ไม่ใช้ศัพท์ programmer ตัวอย่างใน Ai-BOX: กลุ่ม "All services" มี 6 ตัวชี้วัดที่อ่านจาก Excel ตัวอย่าง (บวก ลบ เฉลี่ย ร้อยละ)

**ที่ตกลงไว้:** ตั้งค่าเชื่อมต่อต่อ product · ไม่เก็บ secret/token ในเบราว์เซอร์หรือใน config (REST เก็บแค่ชื่อตัวแปร, Excel เก็บแค่ชื่อ/อีเมล/องค์กรของผู้ล็อกอิน ส่วน token อยู่ฝั่ง server) · เวอร์ชันนี้ dashboard ใช้ข้อมูลตัวอย่างทั้งหมด (ตัวชี้วัดที่ชี้ไปยัง Excel/API ตัวอย่าง อ่านจากไฟล์ตัวอย่างด้วยฟังก์ชันจริง `readTable`/`readJson` ส่วนที่ไม่เจอคอลัมน์จะแสดงเลขตัวอย่าง) การล็อกอิน Microsoft, "ทดสอบการเชื่อมต่อ" และการอ่านไฟล์/API ในตัวแก้ตัวชี้วัดเป็นการจำลอง (`lib/metrics/sample.ts`, `lib/data/mock/samples.ts`)
GraphQL / CSV / Webhook เคยทำแล้วถูกถอดออกตามคำขอ (ดู git commit 760f68b)

**ที่ dev ต้องทำ:** ลงทะเบียนแอปใน Microsoft Entra (single tenant), ต่อ sign-in จริง (authorization code + PKCE ฝั่ง server), เก็บ token แบบเข้ารหัส, route handler หา metric แล้วเรียก Microsoft Graph ด้วย `buildExcelRequests()` + `readTable()` (REST: `buildRequest()` + `readJson()`) ตาม `source` ของ metric, แทน `readWorkbook()`/`readApiAnswer()` ใน `lib/metrics/sample.ts` ด้วยการเรียกจริง (ให้ตัวแก้ตัวชี้วัดแสดง sheet/คอลัมน์/ช่องข้อมูลจริง), เก็บชุดตัวชี้วัดฝั่ง server (`GET /metric-catalogs`, `PUT/DELETE /products/{id}/metrics`), ป้องกัน SSRF ของ REST, ใส่ company SSO ให้ทั้งระบบ
**ต้องตัดสินใจกับเจ้าของข้อมูล:** ตอนดู dashboard ใช้สิทธิ์ของใคร (ผู้เชื่อมต่อไฟล์ หรือผู้ดูแต่ละคน) ดูหัวข้อ "Open decision" ใน [docs/DATA-CONNECTIONS.md](docs/DATA-CONNECTIONS.md)

รายละเอียดทั้งหมด โค้ดตัวอย่าง และ checklist อยู่ใน [docs/DATA-CONNECTIONS.md](docs/DATA-CONNECTIONS.md) และรูปแบบข้อมูลใน [docs/API-CONTRACT.md](docs/API-CONTRACT.md) หัวข้อ "Metrics"

## 9. กล่องข้อความ (Text box) และรูปภาพ

เมนู "เพิ่มกล่อง" มีกล่องข้อความ (widget type `text`): กล่องเดียววางได้หลายรายการ (ข้อความ / รูปภาพ) เรียงลำดับได้ ตั้งค่าได้ที่แผงตั้งค่า

- **ต่อรายการข้อความ:** ฟอนต์ (IBM Plex Sans Thai เป็นค่าแบรนด์/ค่าเริ่มต้น กับ sans, serif, mono ของระบบ), ขนาด (10–160px), ความหนา (400–700), สี (อัตโนมัติตามกล่อง, สีแบรนด์ หรือเลือกเอง), การจัดข้อความ ซ้าย/กลาง/ขวา
- **ต่อรายการรูปภาพ:** อัปโหลด JPG, PNG, SVG · คำอธิบายรูป (alt) · แสดงทั้งรูป/เต็มกล่อง · ความกว้าง % ของกล่อง · ตำแหน่ง
- **เลย์เอาต์ในกล่อง:** ทิศทาง (บนลงล่าง/ซ้ายไปขวา), การจัดแนว, การกระจาย, ระยะห่างระหว่างรายการ, ระยะขอบใน, สีพื้น (รวม "โปร่งใส") และเลื่อนลำดับรายการขึ้น/ลง (เป็น flex layout ไม่ใช่การลากวางอิสระ)
- เนื้อหาข้อความเป็นภาษาเดียว (ไม่แยก ไทย/อังกฤษ เหมือนชื่อกล่อง) สลับภาษา UI แล้วข้อความในกล่องไม่เปลี่ยน

**ข้อจำกัดของเวอร์ชันนี้ (dev ต้องทำต่อ):**
1. รูปเก็บใน localStorage ของเบราว์เซอร์ (`lib/assets/repository.ts`) จึง **ไม่ตามไปกับ dashboard** เมื่อเปิดจากเครื่องอื่นหรือบน Vercel (กล่องจะขึ้นว่า "ไม่พบรูปนี้ในเบราว์เซอร์นี้") ต้องทำ `POST /assets`, `GET /assets/{id}` แล้วตั้ง `NEXT_PUBLIC_DASHBOARD_STORE=api` รายละเอียดใน [docs/API-CONTRACT.md](docs/API-CONTRACT.md) หัวข้อ Assets
2. **ฝั่ง server ต้องตรวจรูปซ้ำ** (ชนิดตามเนื้อไฟล์ ขนาด และ SVG อันตราย) เพราะการตรวจฝั่งเบราว์เซอร์ถูกข้ามได้
3. ยังไม่มีการลบรูปที่ไม่มีกล่องไหนใช้แล้ว (รูปค้างใน localStorage จนเต็มโควตา ~5 MB)
4. ขนาดตัวอักษรเป็น px คงที่ ไม่ย่อขยายตามขนาดกล่อง

**กฎความปลอดภัย (ห้ามละเมิด):** แสดง SVG ที่ผู้ใช้อัปโหลดด้วย `<img>` เท่านั้น ห้ามใส่ inline ใน DOM หรือ `dangerouslySetInnerHTML`

## 10. ธีม (Theme)

ปุ่มพาเลตต์ที่ header เปิดตัวเลือกธีม 5 แบบ: สว่าง (แบรนด์), มืด (แบรนด์), นีออนเรืองแสง, กระจกใส (สว่าง), กระจกใส (มืด) รายละเอียดเต็มอยู่ใน [docs/DESIGN-SYSTEM.md](docs/DESIGN-SYSTEM.md) หัวข้อ Themes

- **ปรับแต่งได้ต่อธีม (เก็บในเบราว์เซอร์):** พื้นหลัง (พรีเซ็ต 3–4 แบบ หรืออัปโหลดรูป JPG/PNG ของตัวเอง ไม่รับ SVG รับไฟล์ได้ถึง 25 MB และย่อเป็น JPEG ให้อัตโนมัติจนพอดีกับที่เก็บ), สีเน้น 5 สี, ความแรงของเอฟเฟกต์ (แสงเรือง/ความฝ้ากระจก: เบา/กลาง/แรง) และปุ่มรีเซ็ตต่อธีม
- **คอมโพเนนต์ไม่แยกตามธีม** ใช้ token สีเดิม (`--card`, `--primary`, ...) ส่วนลุคเฉพาะ (blur, glow) อยู่ท้ายบล็อก Themes ใน `app/globals.css`
- ชุดสีกราฟของนีออนผ่าน palette validator แล้ว; ธีมกระจกใช้ชุดสีเดียวกับสว่าง/มืด
- Export PNG/PDF วาดพื้นหลังลงไฟล์ด้วย แต่ html-to-image จับ `backdrop-filter` ไม่ได้ กล่องกระจกในไฟล์จึงโปร่งแสงแต่ไม่เบลอ
- รูปพื้นหลังเก็บใน localStorage (เหมือนรูปกล่องข้อความ) ไม่ตามผู้ใช้ไปเครื่องอื่น และรูปที่ถูกแทนที่ยังค้างในที่เก็บ ถ้าต่อ backend แล้ว ให้ย้ายไปใช้ `POST /assets` เดียวกัน
- ค่าตั้งค่าธีมเป็นของผู้ใช้ (ไม่ผูกกับ dashboard) ถ้าต้องการเก็บฝั่ง server ให้เพิ่ม repository ใหม่แทน `lib/theme/appearance.ts`

## 11. โลโก้และ favicon ต่อ workspace (Branding)

แต่ละ workspace (= product ในตัวสลับที่ header) ตั้งโลโก้ของตัวเองได้ที่ `/p/{id}/settings/brand` (ปุ่ม "แบรนด์" ที่หน้ารายการ dashboard หรือแท็บ "แบรนด์" ในหน้าตั้งค่า)

- **โลโก้สำหรับโหมดสว่าง และโหมดมืด** (JPG, PNG, SVG) ถ้าตั้งอันเดียวจะใช้ทั้งสองโหมด; **favicon** (JPG, PNG, SVG, ควรเป็นสี่เหลี่ยมจัตุรัสอย่างน้อย 64 px) แสดงบนแท็บเบราว์เซอร์ขณะเปิด workspace นั้น แล้วกลับเป็นไอคอนของแอปเมื่อออกจาก workspace
- **ฟอนต์ของ workspace** (หัวข้อ "ฟอนต์" ในหน้าเดียวกัน): ค่าเริ่มต้น IBM Plex Sans Thai (มากับระบบ ไม่เรียก Google) หรือเลือกจาก Google Fonts (รายการคัดไว้ หรือพิมพ์ชื่ออื่นแล้วระบบตรวจว่ามีจริง) ใช้กับทุกหน้าของ workspace รวมถึงกราฟและกล่องข้อความที่ตั้งเป็นฟอนต์เริ่มต้น และติดไปกับไฟล์ export
  - **ผู้ชมโหลดฟอนต์จาก Google** (IP ถูกส่งไป Google) ถ้าองค์กรไม่ยอม ให้ self-host ฟอนต์แทน (รายละเอียด docs/DESIGN-SYSTEM.md หัวข้อ Workspace font)
  - ฟอนต์ละตินล้วนไม่มีตัวอักษรไทย ข้อความไทยจะใช้ IBM Plex Sans Thai แทน ควรเลือกฟอนต์จากกลุ่มฟอนต์ไทยสำหรับ dashboard ภาษาไทย
  - ชื่อฟอนต์ตรวจรูปแบบ (ตัวอักษร ตัวเลข ช่องว่าง) ก่อนใส่ใน URL/CSS ฝั่ง backend ต้องตรวจเหมือนกัน
- ไม่ได้ตั้ง = ใช้โลโก้ที่มากับ product (`lib/products/*`) หรือชื่อ product เป็นข้อความ
- โลโก้แสดงใน header ของหน้า product, หน้ารายการ dashboard, หน้า dashboard (รวมถึงตอนนำเสนอและ export PNG/PDF)
- เก็บค่าที่ `lib/repositories/branding-repository.ts` (localStorage, คีย์ `aibox-adoption:branding:v1`) ส่วนรูปอยู่ใน asset store เดียวกับรูปกล่องข้อความ จึง **ไม่ตามไปเครื่องอื่น** ต้องทำ `GET/PUT /products/{id}/branding` และ `POST /assets` (docs/API-CONTRACT.md หัวข้อ Branding) แล้วตั้ง `NEXT_PUBLIC_DASHBOARD_STORE=api`
- **ฝั่ง server ต้องตรวจรูปซ้ำ** (ชนิดตามเนื้อไฟล์ ขนาด SVG อันตราย) และให้เฉพาะผู้จัดการที่มีสิทธิ์ `PUT` ได้ SVG แสดงด้วย `<img>` เท่านั้น ห้าม inline
- การสร้าง/แก้ไข/ลบ workspace ดูข้อ 12

## 12. สร้าง workspace ใหม่ในแอป

ตัวสลับ workspace ที่ header มีรายการสุดท้าย "สร้าง workspace ใหม่" เปิดหน้าต่างสร้าง: ตั้งชื่อ (ที่อยู่เว็บ `/p/<id>` สร้างจากชื่อ ถ้าชื่อเป็นไทยล้วนจะใช้ `ws-xxxxx` แก้ไม่ได้หลังสร้าง) และเลือกตัวชี้วัดเริ่มต้น: **ชุดพื้นฐาน** (ผู้ใช้ทั้งหมด/ใช้งานอยู่/ใหม่, ธุรกรรม, จำนวนครั้งที่เข้าใช้), **คัดลอกจาก workspace อื่น** หรือ **เริ่มจากว่าง** แล้วเปิด workspace ใหม่พร้อม dashboard ตัวอย่างหนึ่งอัน

- **ตั้งค่า workspace** (`/p/{id}/settings/workspace`, แท็บ "Workspace"): เปลี่ยนชื่อ, ลบ workspace (ลบ dashboard, การตั้งค่าแหล่งข้อมูล และโลโก้ของมันด้วย) product ที่มากับแอปแสดงให้ดูอย่างเดียว ส่วน **ตัวชี้วัด** (ชื่อไทย-อังกฤษ, กลุ่ม, ชนิด `flow` รายเดือนรวมกัน หรือ `stock` ระดับ ณ จุดเวลา, หน่วย, แหล่งของตัวเลข) แก้ที่แท็บ "ตัวชี้วัด" (ดูหัวข้อ 8)
- ตัวชี้วัดของ workspace เก็บใน `Workspace.metrics`/`groups` (ของ product ที่มากับแอปเก็บใน `lib/repositories/catalog-repository.ts` คีย์ `aibox-adoption:metric-catalogs:v1`) ตัวเลือก "คัดลอกจาก workspace อื่น" คัดลอกชื่อ กลุ่ม ชนิด แต่ให้เริ่มด้วยตัวเลขตัวอย่าง (ยังไม่มี connection)
- **id ของตัวชี้วัดแก้ไม่ได้** (เก็บใน dashboard ที่บันทึกไว้ และใช้ใน API) ลบตัวชี้วัดที่ dashboard ยังใช้อยู่ไม่ได้
- ตัวเลขใน workspace ใหม่เป็น mock ที่สร้างจากชนิดของตัวชี้วัด (`generatedSeries` ใน `lib/data/mock/data.ts`) ต่อแหล่งข้อมูลจริงที่หน้า "แหล่งข้อมูล" เหมือน product อื่น
- เก็บที่ `lib/repositories/workspace-repository.ts` (localStorage คีย์ `aibox-adoption:workspaces:v1`) จึง **ไม่ตามไปเครื่องอื่น** ทำ `GET /workspaces`, `PUT/DELETE /workspaces/{id}` แล้วตั้ง `NEXT_PUBLIC_DASHBOARD_STORE=api` (docs/API-CONTRACT.md หัวข้อ Workspaces) และให้เฉพาะผู้จัดการที่มีสิทธิ์สร้าง/แก้/ลบ
- URL ของ workspace ที่สร้างในเบราว์เซอร์อื่นจะขึ้น "ไม่พบ workspace" จนกว่าจะมี backend
- ในโค้ด: ใช้ `getProduct`/`getMetric` (ไม่ reactive) หรือ `useProducts()` (`lib/products/use-products.ts`, reactive) อย่าอ่าน `lib/workspaces/store` ตรง ๆ; ทุกหน้า workspace ห่อด้วย `WorkspaceGate` (รอโหลด workspace ที่สร้างในแอปและชุดตัวชี้วัดที่แก้ไว้ของ product ที่มากับแอป)

## 13. หน้า Login (SSO อย่างเดียว) และลืมรหัสผ่าน

ก่อนเข้าหน้าแรก ผู้ใช้ที่ยังไม่ login จะถูกพาไป `/login` (จำหน้าที่จะไปไว้ใน `?next=` แล้วพากลับหลัง login)
- **ทางเข้าเดียวคือ "เข้าสู่ระบบด้วย Microsoft"** (SSO ของบริษัท) แอปนี้ **ไม่มีรหัสผ่านของตัวเอง** ไม่มีฟอร์มกรอกอีเมล/รหัสผ่าน
- ลิงก์ "ลืมรหัสผ่านบัญชี Microsoft?" ไปที่ `/forgot-password` เป็นหน้าแนะนำ: ตั้งรหัสผ่านใหม่ที่หน้าของ Microsoft (`passwordreset.microsoftonline.com`) แล้วกลับมา login หรือติดต่อผู้ดูแลไอที (รหัสผ่านนั้น Microsoft เป็นผู้ดูแล ไม่มีอีเมลรีเซ็ตจากแอปนี้)
- ถ้า backend ปฏิเสธ จะส่งกลับ `/login?error=denied` (บัญชีนี้ไม่ได้รับสิทธิ์) หรือ `?error=failed` (ยกเลิก/หมดอายุ) หน้า login แสดงข้อความตามรหัส
- ใน header มีเมนูผู้ใช้ (ตัวอักษรแรกของชื่อ) แสดงชื่อ อีเมล และปุ่ม "ออกจากระบบ"

**ตอนนี้เป็นการจำลอง** (`NEXT_PUBLIC_AUTH_PROVIDER` ไม่ตั้ง = `mock`): ปุ่ม Microsoft เปิดหน้าต่างเลือกบัญชีตัวอย่าง (ไม่ติดต่อ Microsoft) "session" คือ cookie `aibox_session` ที่เบราว์เซอร์เขียนเอง ใครก็ปลอมได้ **จึงไม่ได้ป้องกันอะไร** หน้า login มีข้อความแจ้งโหมดสาธิตอยู่ อย่าเอาไปแสดงเป็นระบบความปลอดภัยจริง

สิ่งที่ dev ต้องทำ (สัญญาอยู่ใน docs/API-CONTRACT.md หัวข้อ Auth):
1. Entra app (ใช้ตัวเดียวกับการเชื่อม Excel ได้, single tenant, scope `openid profile email`) ทำ `/auth/microsoft/login` กับ `/auth/microsoft/callback` ตรวจ `state`, `nonce` และ tenant แล้วตั้ง cookie `aibox_session` แบบ `HttpOnly; Secure; SameSite=Lax`
2. `GET /auth/session`, `POST /auth/logout`, แล้วตั้ง `NEXT_PUBLIC_AUTH_PROVIDER=api`
3. **ทุก `/api` route ต้องตรวจ session เอง** (middleware แค่ดูว่ามี cookie เพื่อ redirect)
4. ตัดสินใจว่าใครเข้าได้ (ทุกคนใน tenant หรือเฉพาะกลุ่ม ถ้าไม่ผ่านให้ `error=denied`) และบันทึก audit log การเข้า/ออกจากระบบ

ในโค้ด: `lib/auth/` (`authProvider`, `useSession`, `safeNext`), `middleware.ts`, `components/auth/*`, หน้า `app/login`, `app/forgot-password` ปุ่ม Microsoft ใช้ไอคอน lucide และชื่อเป็นข้อความ (Simple Icons ไม่มีโลโก้ Microsoft และห้ามวาดเลียนแบบ)
