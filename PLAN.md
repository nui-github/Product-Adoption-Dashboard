# แผนงาน: Ai-BOX Product Adoption Dashboard (Frontend + Mock data)

> สถานะ: **รออนุมัติ** · วันที่ 2026-11-30
> ผู้ใช้หลัก: Manager → นำเสนอ C-level · ส่งต่อ dev ให้ต่อ API

## 1. สรุปสิ่งที่ตกลงแล้ว

| หัวข้อ | ตัดสินใจ |
|---|---|
| Framework | Next.js (App Router) + TypeScript |
| UI | shadcn/ui + Tailwind CSS v4 |
| ภาษา | ไทย + อังกฤษ สลับได้ (i18n) |
| Widget v1 | KPI (ตัวเลขใหญ่ + badge YoY/MoM) และ Line/Area chart (+ แถบ Plan/Target) |
| ฟีเจอร์นำเสนอ | Present mode, Export PNG/PDF, Global date range filter, Dark mode |
| เก็บ config dashboard | localStorage ผ่าน repository interface (dev สลับเป็น API ได้ไฟล์เดียว) |
| Multi-product | สร้าง dashboard แยกตาม product ได้ (Ai-BOX เป็น product แรก) |
| Deploy | GitHub → Vercel |

## 2. Stack และ library

| งาน | Library | เหตุผล |
|---|---|---|
| Framework | `next` 15, `react` 19, TypeScript strict | ตามที่เลือก, Vercel รองรับเต็ม |
| UI | `shadcn/ui` (Button, Card, Sheet, Dialog, Select, Tabs, Popover, Calendar, DropdownMenu, Badge, Tooltip, Sonner) | ตาม brief |
| Grid ลาก/ย่อขยายกล่อง | `react-grid-layout` | มาตรฐานสำหรับ dashboard builder, รองรับ resize + responsive breakpoints |
| Chart | `recharts` ผ่าน shadcn `chart` component | shadcn ใช้ตัวนี้อยู่แล้ว ธีมตาม CSS variables |
| State | `zustand` (+ persist ผ่าน repository) | เบา อ่านง่าย dev vibe ต่อได้ |
| Validation / schema | `zod` | schema ของ Dashboard/Widget ใช้ทั้ง validate และเป็น contract ให้ backend |
| i18n | dictionary `th.json` / `en.json` + `useT()` hook (เก็บ locale ใน cookie) | ไม่ผูก routing, dev เพิ่มคำง่าย |
| Dark mode | `next-themes` | มาตรฐานคู่ shadcn |
| Date range | ช่วงที่ใช้บ่อย + "กำหนดเอง" เลือกวันเริ่ม/สิ้นสุดจากตารางวัน กดหัวเดือน/ปีเพื่อเปลี่ยนเดือนหรือปีจากตารางเดือน (`month-grid.tsx`) | ตัวกรองช่วงเวลาเดียวทั้งหน้า |
| Export | `html-to-image` (PNG) + `jspdf` (PDF) | client-side ไม่ต้องมี server |
| Font | IBM Plex Sans Thai ผ่าน `next/font/google` | ตาม Brand CI |

> Node ในเครื่อง: v20.12 — ใช้ได้กับ Next.js 15

## 3. Design system (ตาม Brand CI 2025 + `aibox-design-system`)

- สีหลัก: Navy `#010136`, Blue `#1F5DF9`, Green `#16EA9E` · รอง: Gray `#666666`, White `#FFFFFF` · Gradient `#1F5DF9 → #16EA9E`
- Map เข้า shadcn CSS variables (`--primary`, `--accent`, `--chart-1..5`, `--background`, …) ใน `globals.css` ทั้ง light/dark
- ดึง radius/spacing จาก `--aibox-*` tokens (radius 8/12/16px) ให้ตรง design system เดิม
- โลโก้: ใช้ `logo-ai-box.svg` (navy) ในธีมสว่าง และทำเวอร์ชันตัวอักษรขาว + กล่อง gradient สำหรับธีมมืด (ตาม CI หน้า 4) — ไม่เปลี่ยนสี/สัดส่วน ตามข้อห้าม
- สไตล์กล่อง KPI อ้างอิงภาพ: variant `navy` (พื้น gradient น้ำเงินเข้ม ตัวเลขขาว), `light` (ฟ้าอ่อน ตัวเลข navy), `outline`
- Badge: เขียว = เพิ่มขึ้น, ส้ม/แดง = ลดลง (ตามภาพ) + ลูกศร ไม่พึ่งสีอย่างเดียว (a11y)

## 4. Flow การใช้งาน

```
[เลือก Product] → [รายการ Dashboard ของ product] → [+ สร้างใหม่]
   → (1) เลือก Layout template
   → (2) Edit mode: คลิกกล่อง → แผงตั้งค่า (Sheet ด้านขวา)
         - Data source: product + metric (เช่น ai-box / etax.transactions)
         - รูปแบบแสดงผล: KPI | Line | Area
         - การเปรียบเทียบ: YoY / MoM / none
         - ชื่อกล่อง TH/EN, สี variant, หน่วย/format (K, M, %)
         - (chart) แสดงแถบ Plan/Target ได้
   → (3) ลากย้าย / ลากมุมเพื่อย่อขยาย / เพิ่ม–ลบ–duplicate กล่อง
   → (4) Save → Present mode (เต็มจอ ซ่อนปุ่มแก้ไข) / Export PNG-PDF
```

Layout template เริ่มต้น:
1. **Executive Overview** — จำลองภาพตัวอย่าง (KPI ซ้าย 2/3, กราฟ 4 อันขวา)
2. **KPI Grid** — KPI 4 คอลัมน์ × 2 แถว
3. **KPI + Trends** — KPI แถวบน 4 กล่อง + กราฟ 2 คอลัมน์ด้านล่าง
4. **Blank** — เริ่มจากว่าง

## 5. Data model (ย่อ)

```ts
Product      { id, name, logo, metrics: MetricDef[] }
MetricDef    { id: "etax.transactions", label: {th,en}, unit, kind: "count"|"amount"|"percent", series: "monthly"|"snapshot" }
Dashboard    { id, productId, name, templateId, dateRange, widgets: Widget[], updatedAt }
Widget       { id, type: "kpi"|"line"|"area", title: {th,en},
               source: { productId, metricId, aggregation: "sum"|"latest"|"avg" },
               display: { variant, format, compare: "yoy"|"mom"|"none", showPlan? },
               layout: { x, y, w, h } }
```

- **DataProvider interface** (`lib/data/provider.ts`): `getKpi(source, range)`, `getSeries(source, range)` → มี `mockProvider` (ข้อมูลจากภาพ: 65 clients, 18 go-live, E-TAX 321K/401K/351K/322K ฯลฯ) และ `apiProvider` stub ที่ dev เติม `fetch` จริง
- **DashboardRepository** (`lib/repositories/`): `localStorageRepo` ใช้ตอนนี้, `apiRepo` stub
- สลับด้วย env: `NEXT_PUBLIC_DATA_MODE=mock|api`
- เพิ่ม product ใหม่ = เพิ่มไฟล์ใน `lib/products/` (registry) ไม่ต้องแก้ UI

## 6. โครงสร้างโปรเจ็ค

```
app/
  layout.tsx, globals.css             # font, theme, tokens
  page.tsx                            # redirect → /p/ai-box
  p/[productId]/page.tsx              # รายการ dashboard ของ product
  p/[productId]/d/[dashboardId]/page.tsx   # view / edit / present
  p/[productId]/new/page.tsx          # เลือก layout template
components/
  ui/                                 # shadcn (generated)
  brand/Logo.tsx
  dashboard/  DashboardGrid, Toolbar, DateRangeFilter, PresentMode, ExportMenu
  widgets/    registry.ts, WidgetFrame, kpi/, line/, area/, WidgetSettingsSheet
lib/
  schema/      zod schemas (dashboard, widget)
  data/        provider.ts, mock/, api/
  repositories/ localStorage.ts, api.ts
  products/    registry.ts, ai-box.ts
  templates/   layout templates
  i18n/        th.json, en.json, useT.ts
  store/       dashboard-store.ts (zustand)
  format.ts    number/percent formatter (321K, 1.4M)
public/brand/  logo-ai-box.svg, logo-ai-box-white.svg
docs/          (ดูข้อ 7)
```

Widget registry pattern: เพิ่ม widget ชนิดใหม่ = สร้างโฟลเดอร์ `widgets/<type>/` (Component + Settings + defaults) แล้วลงทะเบียนใน `registry.ts` จุดเดียว — dev หรือ AI vibe ต่อได้ง่าย

## 7. ไฟล์เอกสาร (md)

| ไฟล์ | เนื้อหา |
|---|---|
| `README.md` | ภาพรวม, วิธีรัน, scripts, env |
| `HANDOFF.md` | ส่งต่อ dev: อะไรเป็น mock, จุดที่ต้องต่อ API (checklist), ลำดับงานแนะนำ |
| `CLAUDE.md` + `AGENTS.md` | กติกาสำหรับ AI vibe code ต่อ (โครงสร้าง, conventions, ห้ามแก้อะไร) |
| `docs/ARCHITECTURE.md` | layer, data flow, state, diagram |
| `docs/API-CONTRACT.md` | endpoint + request/response JSON ที่ frontend คาดหวัง (จาก zod schema) |
| `docs/DESIGN-SYSTEM.md` | สี, font, token mapping, การใช้โลโก้ |
| `docs/ADD-WIDGET.md` / `docs/ADD-PRODUCT.md` | step-by-step เพิ่ม widget / product |
| `docs/DEPLOY.md` | GitHub → Vercel, env vars |
| `.env.example` | ตัวแปรทั้งหมด |

## 8. Skills ที่จะใช้

- `frontend-design` — ทิศทาง visual ไม่ให้ดู template
- `dataviz` — สี/รูปแบบกราฟ, KPI tile, legend, dark mode ของกราฟ
- `design:design-handoff` — เขียน HANDOFF.md / spec ให้ dev
- `design:accessibility-review` — ตรวจ contrast (เขียวบนขาว, navy) ก่อนส่ง
- `run` + Browser preview — dev server และ preview ในแอปให้สั่งแก้ต่อได้ทันที

## 9. ลำดับงาน (milestones)

1. Scaffold Next.js + Tailwind + shadcn, ใส่ tokens/font/logo, light/dark → **เปิด dev server + preview**
2. Data layer: schema, product registry (Ai-BOX), mock provider, repository
3. Widgets: KPI + Line/Area + WidgetFrame + registry
4. Dashboard grid (drag/resize) + Edit/View + settings sheet
5. Layout templates + หน้าเลือก template + หน้ารายการ dashboard
6. Date range filter, i18n TH/EN, Present mode, Export PNG/PDF
7. เอกสารทั้งหมด + `git init` + `.gitignore` + ตรวจ `npm run build` ผ่าน (พร้อม push GitHub/Vercel)

## 10. นอกขอบเขต v1 (บันทึกไว้)

- Login / สิทธิ์ผู้ใช้ / แชร์ dashboard ข้ามคน
- API จริง, DB จริง (มี stub + contract ให้)
- Widget ชนิด Bar/Donut, Client logos/Table (registry รองรับ เพิ่มภายหลัง)
- โลโก้ลูกค้าจริง (KTC, H&M ฯลฯ) — ใช้ placeholder เพราะเป็นข้อมูล confidential

## 11. ข้อสังเกต

- ภาพตัวอย่างมีหัวกระดาษ "CONFIDENTIAL : NETBAY" — จะทำ footer ตั้งค่าได้ใน dashboard
- Mock data ใช้ตัวเลขจากภาพ (ม.ค.–เม.ย. 2025) เพื่อเห็นภาพตรงกับของเดิม
