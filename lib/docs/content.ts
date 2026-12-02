/**
 * The text of the docs (/docs). One list of pages; each page is a list of blocks, so a page is data, not layout.
 * Every string is a { th, en } pair read with `l()`. When a screen, a button label or a step changes in the app,
 * change it here too (the labels below are the ones on screen: lib/i18n/dictionaries.ts).
 * The diagrams are drawn in components/docs/flow-diagrams.tsx; a page picks one with a `diagram` block.
 */
import type { LocalizedText } from "@/lib/schema/dashboard";

export type DiagramId = "journey" | "metric" | "modes";

export type DocBlock =
  | { kind: "p"; text: LocalizedText }
  | { kind: "h2"; id: string; text: LocalizedText }
  | { kind: "h3"; text: LocalizedText }
  | { kind: "steps"; items: LocalizedText[] }
  | { kind: "list"; items: LocalizedText[] }
  /** "tip": a hint. "demo": what is simulated or kept only in this browser in this build. */
  | { kind: "note"; tone: "tip" | "demo"; text: LocalizedText }
  | { kind: "table"; head: LocalizedText[]; rows: LocalizedText[][] }
  /** A button into the app. `to` is a path inside the workspace the person came from: "" (dashboards), "new", "settings/metrics"… */
  | { kind: "go"; label: LocalizedText; to: string }
  | { kind: "diagram"; id: DiagramId; caption: LocalizedText };

export interface DocPage {
  /** "" is the first page; "flow/metrics" is /docs/flow/metrics. */
  slug: string;
  group: "guide" | "flow";
  title: LocalizedText;
  summary: LocalizedText;
  blocks: DocBlock[];
}

const x = (th: string, en: string): LocalizedText => ({ th, en });

export const docGroups: Array<{ id: DocPage["group"]; label: "docs.group.guide" | "docs.group.flow" }> = [
  { id: "guide", label: "docs.group.guide" },
  { id: "flow", label: "docs.group.flow" },
];

export const docPages: DocPage[] = [
  // ───────────────────────────── Guides ─────────────────────────────
  {
    slug: "",
    group: "guide",
    title: x("เริ่มต้นใช้งาน", "Getting started"),
    summary: x(
      "ระบบนี้รวมตัวเลขการใช้งานของแต่ละ product เป็นแดชบอร์ดที่เปิดดู นำเสนอ และส่งออกได้",
      "This system gathers how each product is used into dashboards you can read, present and export.",
    ),
    blocks: [
      { kind: "h2", id: "what", text: x("ระบบนี้ทำอะไร", "What it does") },
      {
        kind: "p",
        text: x(
          "แต่ละ product มี **workspace** ของตัวเอง ใน workspace มีตัวชี้วัด (ตัวเลขที่อยากติดตาม เช่น ลูกค้าที่ใช้งานจริง ธุรกรรมต่อเดือน) และแดชบอร์ดที่เอาตัวเลขเหล่านั้นมาวางเป็นกล่องตัวเลขและกราฟ ผู้จัดการเลือกช่วงวันที่ ปรับเลย์เอาต์ แล้วนำเสนอหรือส่งออกเป็นไฟล์ได้เลย",
          "Each product has its own **workspace**. A workspace holds metrics (the numbers you want to follow, such as active customers or transactions per month) and dashboards that lay those numbers out as number boxes and charts. A manager picks a date range, arranges the layout, then presents it or exports it as a file.",
        ),
      },
      { kind: "h2", id: "order", text: x("ลำดับการใช้งาน", "The order to follow") },
      {
        kind: "steps",
        items: [
          x("เข้าสู่ระบบด้วยบัญชี Microsoft ของบริษัท", "Sign in with your company Microsoft account."),
          x("เลือก workspace ที่มีอยู่ หรือสร้าง workspace ใหม่สำหรับ product ของคุณ", "Pick an existing workspace, or create a new one for your product."),
          x("ตั้งค่าแหล่งข้อมูล (REST API หรือ Excel Online) และสร้างตัวชี้วัด", "Set up the data source (REST API or Excel Online) and create the metrics."),
          x("สร้างแดชบอร์ดจากเลย์เอาต์ที่ชอบ", "Create a dashboard from a layout you like."),
          x("ปรับเลย์เอาต์และตั้งค่ากล่อง แล้วบันทึก", "Arrange the layout, set up the boxes, then save."),
          x("เปิดดู นำเสนอ หรือส่งออกเป็น PNG / PDF", "Read it, present it, or export it as PNG / PDF."),
        ],
      },
      {
        kind: "note",
        tone: "tip",
        text: x(
          "workspace **Ai-BOX** มีตัวชี้วัดพร้อมใช้แล้ว ข้ามขั้นที่ 2-3 แล้วสร้างแดชบอร์ดได้ทันที",
          "The **Ai-BOX** workspace already has its metrics. Skip steps 2 and 3 and create a dashboard right away.",
        ),
      },
      { kind: "go", label: x("ไปที่หน้าแดชบอร์ด", "Go to the dashboards"), to: "" },
      { kind: "h2", id: "signin", text: x("เข้าสู่ระบบ", "Signing in") },
      {
        kind: "p",
        text: x(
          "ระบบใช้บัญชี Microsoft ของบริษัท (single sign-on) ไม่มีช่องรหัสผ่านในแอปนี้ ถ้าลืมรหัสผ่าน กด **ลืมรหัสผ่านบัญชี Microsoft?** ที่หน้าเข้าสู่ระบบ จะพาไปขั้นตอนตั้งรหัสใหม่ที่ Microsoft ออกจากระบบได้ที่เมนูบัญชีมุมขวาบน",
          "The system uses your company Microsoft account (single sign-on). There is no password field in this app. If you forgot the password, choose **Forgot your Microsoft password?** on the sign-in page: it leads to the steps for setting a new one on Microsoft. Sign out from the account menu at the top right.",
        ),
      },
      { kind: "h2", id: "words", text: x("คำที่ใช้ในคู่มือ", "Words used in these docs") },
      {
        kind: "table",
        head: [x("คำ", "Term"), x("ความหมาย", "Meaning")],
        rows: [
          [x("Workspace", "Workspace"), x("พื้นที่ของ product หนึ่งตัว มีแดชบอร์ด แหล่งข้อมูล ตัวชี้วัด และโลโก้ของตัวเอง", "One product's space, with its own dashboards, data source, metrics and logo.")],
          [x("ตัวชี้วัด", "Metric"), x("ตัวเลขที่ติดตามรายเดือน มาจาก API, ไฟล์ Excel หรือตัวเลขตัวอย่าง", "A number followed month by month. It comes from an API, an Excel file or sample numbers.")],
          [x("แหล่งข้อมูล", "Data source"), x("วิธีเข้าถึงระบบที่เก็บตัวเลข (REST API หรือ Excel Online) ตั้งครั้งเดียวต่อ workspace", "How the system reaches where the numbers live (REST API or Excel Online). Set once per workspace.")],
          [x("แดชบอร์ด", "Dashboard"), x("หน้าที่รวมกล่องหลายกล่อง พร้อมช่วงวันที่ ใช้ดู นำเสนอ และส่งออก", "A page of boxes with one date range, for reading, presenting and exporting.")],
          [x("กล่อง", "Box (widget)"), x("หนึ่งช่องบนแดชบอร์ด: ตัวเลข (KPI) กราฟ หรือกล่องข้อความ", "One tile on a dashboard: a number (KPI), a chart, or a text box.")],
          [x("เลย์เอาต์", "Layout"), x("แม่แบบการวางกล่อง ใช้เลือกตอนสร้างแดชบอร์ด แล้วปรับต่อได้", "A starting arrangement of boxes, picked when creating a dashboard and changed afterwards.")],
        ],
      },
      {
        kind: "note",
        tone: "demo",
        text: x(
          "เวอร์ชันนี้เป็นตัวต้นแบบ: ตัวเลขในกล่องเป็นข้อมูลตัวอย่าง แดชบอร์ดและการตั้งค่าเก็บในเบราว์เซอร์นี้เท่านั้น การเข้าสู่ระบบและการทดสอบการเชื่อมต่อเป็นการจำลอง นักพัฒนาจะต่อกับระบบจริงทีหลัง",
          "This build is a prototype: the numbers in boxes are sample data, dashboards and settings stay in this browser only, and sign-in and connection tests are simulated. A developer connects the real systems later.",
        ),
      },
    ],
  },
  {
    slug: "workspace",
    group: "guide",
    title: x("Workspace", "Workspaces"),
    summary: x("สลับ สร้าง และลบ workspace", "Switch, create and delete workspaces."),
    blocks: [
      { kind: "h2", id: "what", text: x("workspace คืออะไร", "What a workspace is") },
      {
        kind: "p",
        text: x(
          "workspace คือ product หนึ่งตัวพร้อมของที่เป็นของมันเอง: แดชบอร์ด แหล่งข้อมูล ตัวชี้วัด โลโก้ และฟอนต์ การตั้งค่าของ workspace หนึ่งไม่กระทบอีกอัน",
          "A workspace is one product with everything that belongs to it: dashboards, data source, metrics, logo and font. Settings of one workspace never touch another.",
        ),
      },
      { kind: "h2", id: "switch", text: x("สลับ workspace", "Switching") },
      {
        kind: "p",
        text: x(
          "กดชื่อ product ที่แถบบนสุด (ข้างโลโก้ Product adoption) แล้วเลือก workspace ที่ต้องการ",
          "Open the product name in the top bar (next to the Product adoption logo) and choose a workspace.",
        ),
      },
      { kind: "h2", id: "create", text: x("สร้าง workspace ใหม่", "Creating a workspace") },
      {
        kind: "steps",
        items: [
          x("เปิดรายการ product ที่แถบบน แล้วเลือก **สร้าง workspace ใหม่**", "Open the product list in the top bar and choose **New workspace**."),
          x("กรอก **ชื่อ** เช่น Netbay HR", "Enter a **Name**, for example Netbay HR."),
          x("ตรวจ **ที่อยู่เว็บ** ที่ระบบตั้งให้ ใช้ตัวอักษร ตัวเลข และขีด แก้ไม่ได้หลังสร้าง", "Check the **Web address** filled in for you. Letters, numbers and dashes. It can't change after creation."),
          x("เลือก **ตัวชี้วัดเริ่มต้น** (ดูตารางด้านล่าง)", "Choose the **Metrics to start with** (see the table below)."),
          x("กด **สร้าง workspace** ระบบพาไปหน้าแดชบอร์ดของ workspace นั้น", "Choose **Create workspace**. You land on that workspace's dashboards."),
        ],
      },
      {
        kind: "table",
        head: [x("ตัวเลือก", "Option"), x("ได้อะไร", "What you get")],
        rows: [
          [x("ชุดพื้นฐาน", "Basic set"), x("ตัวชี้วัดพร้อมใช้ 5 ตัว (ผู้ใช้ กิจกรรม การใช้งาน) แก้ไขได้", "Five ready metrics (users, activity, usage) you can edit.")],
          [x("คัดลอกจาก workspace อื่น", "Copy from another workspace"), x("ตัวชี้วัดและกลุ่มชุดเดียวกัน แต่ตัวเลขตัวอย่างใหม่ และยังไม่มีแหล่งข้อมูล", "The same metrics and groups with new sample numbers, and no data source yet.")],
          [x("เริ่มจากว่าง", "Start empty"), x("ไม่มีตัวชี้วัด เพิ่มเองที่แท็บตัวชี้วัด", "No metrics. Add your own on the Metrics tab.")],
        ],
      },
      {
        kind: "note",
        tone: "tip",
        text: x(
          "workspace ที่ไม่มีตัวชี้วัดยังสร้างแดชบอร์ดได้ แต่จะเพิ่มได้เฉพาะกล่องข้อความ จนกว่าจะมีตัวชี้วัด",
          "A workspace with no metrics can still hold dashboards, but only text boxes can be added until it has metrics.",
        ),
      },
      { kind: "h2", id: "rename", text: x("เปลี่ยนชื่อและลบ", "Renaming and deleting") },
      {
        kind: "p",
        text: x(
          "เปิดแท็บ **Workspace** ในหน้าตั้งค่า เปลี่ยนชื่อได้ หรือลบทั้ง workspace (แดชบอร์ด แหล่งข้อมูล และโลโก้จะหายจากเบราว์เซอร์นี้ ย้อนกลับไม่ได้) workspace ที่มากับแอป เช่น Ai-BOX แสดงให้ดูแต่ลบหรือเปลี่ยนชื่อที่นี่ไม่ได้",
          "Open the **Workspace** tab in settings to rename it or delete the whole workspace (its dashboards, data source and logo are removed from this browser, and that can't be undone). Workspaces that come with the app, such as Ai-BOX, are shown but can't be renamed or deleted here.",
        ),
      },
      {
        kind: "note",
        tone: "demo",
        text: x(
          "workspace ที่สร้างเองอยู่ในเบราว์เซอร์นี้เท่านั้น คนอื่นหรือเบราว์เซอร์อื่นจะไม่เห็น จนกว่าจะมี backend เก็บ",
          "Workspaces you create live in this browser only. Other people and other browsers won't see them until a backend stores them.",
        ),
      },
    ],
  },
  {
    slug: "settings",
    group: "guide",
    title: x("การตั้งค่า", "Settings"),
    summary: x("แหล่งข้อมูล ตัวชี้วัด แบรนด์ และ workspace", "Data source, metrics, brand and workspace."),
    blocks: [
      {
        kind: "p",
        text: x(
          "ตั้งค่าของ workspace อยู่ในสี่แท็บ เปิดจากปุ่ม **แหล่งข้อมูล**, **ตัวชี้วัด**, **แบรนด์** บนหน้าแดชบอร์ด แล้วสลับแท็บได้เหนือหัวข้อของทุกหน้าตั้งค่า",
          "A workspace's settings are four tabs. Open them from the **Data source**, **Metrics** and **Brand** buttons on the dashboards page, then switch between tabs above the title of any settings page.",
        ),
      },
      { kind: "h2", id: "data", text: x("แหล่งข้อมูล: เชื่อมต่อเท่านั้น", "Data source: connecting only") },
      {
        kind: "p",
        text: x(
          "แท็บนี้บอกแค่ว่า **เข้าถึงระบบที่เก็บตัวเลขได้อย่างไร** ส่วนว่าตัวเลขแต่ละตัวมาจาก sheet คอลัมน์ หรือช่องไหน ไปตั้งที่แท็บตัวชี้วัด มีสองแบบให้เลือก ตั้งได้ทั้งสองแบบ ป้ายสีเหลือง “ยังไม่ได้ตั้งค่า” บอกว่าแบบไหนยังไม่ได้ตั้ง",
          "This tab only says **how to reach the system where the numbers live**. Which sheet, column or field makes each number is set on the Metrics tab. There are two kinds, and you can set up both. A yellow “Not set up” badge shows which one still needs it.",
        ),
      },
      { kind: "h3", text: x("REST API", "REST API") },
      {
        kind: "steps",
        items: [
          x("เลือกการ์ด **REST API**", "Choose the **REST API** card."),
          x("กรอก **URL** ของ API (ต้องเป็น https)", "Enter the API's **URL** (https only)."),
          x("เลือก **วิธี** ยืนยันตัวตน: ไม่มี, API key ใน header, Bearer token หรือ Basic", "Choose the authentication **Method**: None, API key in a header, Bearer token or Basic."),
          x("ใส่ **ชื่อตัวแปร secret** (ชื่อของ environment variable บนเซิร์ฟเวอร์ เช่น ETAX_API_KEY) ห้ามพิมพ์ค่า key จริงลงช่องนี้", "Enter the **Secret variable name** (the name of a server environment variable, such as ETAX_API_KEY). Never type the key itself."),
          x("กด **ทดสอบการเชื่อมต่อ** แล้ว **บันทึกการตั้งค่า**", "Choose **Test connection**, then **Save settings**."),
        ],
      },
      { kind: "h3", text: x("Excel Online", "Excel Online") },
      {
        kind: "steps",
        items: [
          x("เลือกการ์ด **Excel Online**", "Choose the **Excel Online** card."),
          x("กด **เข้าสู่ระบบด้วย Microsoft** แล้วอนุญาตให้แอปอ่านไฟล์ (อ่านอย่างเดียว ไม่แก้หรือลบไฟล์)", "Choose **Sign in with Microsoft** and allow the app to read files (read only; it never changes or deletes them)."),
          x("วาง **ลิงก์ของไฟล์ Excel** จาก OneDrive หรือ SharePoint (ใน Excel Online: แชร์ แล้วคัดลอกลิงก์)", "Paste the **link to the Excel file** from OneDrive or SharePoint (in Excel Online: Share, then Copy link)."),
          x("กด **ตรวจไฟล์** แล้ว **บันทึกการตั้งค่า**", "Choose **Check file**, then **Save settings**."),
        ],
      },
      {
        kind: "note",
        tone: "demo",
        text: x(
          "หน้าต่างเข้าสู่ระบบ Microsoft และปุ่มทดสอบเป็นการจำลอง ไม่ได้ติดต่อ Microsoft หรือ API จริง และแดชบอร์ดยังใช้ตัวเลขตัวอย่างแม้บันทึกการเชื่อมต่อไว้แล้ว",
          "The Microsoft sign-in window and the test button are simulated. They don't contact Microsoft or your API, and dashboards still show sample numbers even when a connection is saved.",
        ),
      },
      { kind: "h2", id: "metrics", text: x("ตัวชี้วัด", "Metrics") },
      {
        kind: "p",
        text: x(
          "แท็บตัวชี้วัดคือรายการตัวเลขที่ workspace แสดงได้ จัดเป็นกลุ่ม แต่ละตัวบอกว่าตัวเลขมาจากไหน ทุก product แก้ได้ รวมถึง product ที่มากับแอป",
          "The Metrics tab lists the numbers a workspace can show, grouped, each saying where its numbers come from. Every product's metrics can be edited, built-in ones too.",
        ),
      },
      {
        kind: "list",
        items: [
          x("**สร้างกลุ่ม** จัดตัวชี้วัดเป็นหัวข้อ ซึ่งเป็นหัวข้อในตัวเลือกตอนตั้งค่ากล่อง เปลี่ยนชื่อหรือลบกลุ่มที่ว่างได้", "**New group** arranges metrics under headings, the same headings shown when you set up a box. Groups can be renamed, and deleted when empty."),
          x("**สร้างตัวชี้วัด** เลือกก่อนว่ามาจาก API หรือ Excel Online ตั้งชื่อเอง แล้วเลือกช่องหรือคอลัมน์ (ดูขั้นตอนเต็มใน User flow)", "**New metric**: choose API or Excel Online first, name it, then pick the fields or columns (the full steps are under User flow)."),
          x("ป้ายสีเหลือง **ยังไม่ได้เชื่อมต่อ** ข้างตัวชี้วัด แปลว่าแหล่งข้อมูลของมันยังไม่ได้ตั้งค่า", "A yellow **Not connected** badge next to a metric means its data source isn't set up yet."),
          x("ตัวชี้วัดที่แดชบอร์ดใช้อยู่ลบไม่ได้ และ id ของตัวชี้วัดแก้ไม่ได้ เพราะแดชบอร์ดที่บันทึกไว้อ้างอิงอยู่", "A metric a dashboard uses can't be deleted, and a metric's id never changes, because saved dashboards point to it."),
        ],
      },
      { kind: "go", label: x("เปิดแท็บตัวชี้วัด", "Open the Metrics tab"), to: "settings/metrics" },
      { kind: "h2", id: "brand", text: x("แบรนด์", "Brand") },
      {
        kind: "p",
        text: x(
          "ตั้งโลโก้ ไอคอนแท็บเบราว์เซอร์ (favicon) และฟอนต์ของ workspace ทุกหน้าของ workspace นั้นใช้ร่วมกัน",
          "Set the workspace's logo, browser-tab icon (favicon) and font. Every page of the workspace uses them.",
        ),
      },
      {
        kind: "list",
        items: [
          x("โลโก้แยกสำหรับโหมดสว่างและโหมดมืด (JPG, PNG หรือ SVG) ถ้าตั้งอันเดียวจะใช้ทั้งสองโหมด ใช้เวอร์ชันสีขาวหรือสีอ่อนสำหรับโหมดมืด", "Separate logos for light and dark mode (JPG, PNG or SVG). With only one, it is used in both. Use a white or light version for dark mode."),
          x("Favicon: รูปสี่เหลี่ยมจัตุรัส อย่างน้อย 64 px", "Favicon: a square image, at least 64 px."),
          x("ฟอนต์: ค่าเริ่มต้นคือ IBM Plex Sans Thai หรือเลือกฟอนต์จาก Google Fonts ฟอนต์ที่ไม่มีป้าย “ไทย” จะไม่มีตัวอักษรไทย ข้อความไทยจะใช้ IBM Plex Sans Thai แทน", "Font: IBM Plex Sans Thai by default, or a Google font. A font without the “Thai” tag has no Thai letters, so Thai text falls back to IBM Plex Sans Thai."),
        ],
      },
      { kind: "h2", id: "workspace", text: x("Workspace", "Workspace") },
      {
        kind: "p",
        text: x("เปลี่ยนชื่อหรือลบ workspace (ดูหน้า Workspace)", "Rename or delete the workspace (see the Workspaces page)."),
      },
    ],
  },
  {
    slug: "dashboards",
    group: "guide",
    title: x("สร้างแดชบอร์ด", "Creating a dashboard"),
    summary: x("เลือกเลย์เอาต์ ตั้งชื่อ แล้วเริ่มปรับแต่ง", "Pick a layout, name it, then start adjusting."),
    blocks: [
      { kind: "h2", id: "list", text: x("หน้ารายการแดชบอร์ด", "The dashboards page") },
      {
        kind: "p",
        text: x(
          "เลือก workspace แล้วจะเห็นแดชบอร์ดทั้งหมดของ product นั้นเป็นการ์ด แต่ละใบแสดงภาพเลย์เอาต์ ช่วงวันที่ จำนวนกล่อง และวันที่แก้ไขล่าสุด กดการ์ดเพื่อเปิด ปุ่มลบอยู่ที่การ์ด จะถามยืนยันก่อน และลบแล้วกู้คืนไม่ได้",
          "Choose a workspace to see all of its dashboards as cards. Each shows the layout, date range, number of boxes and when it was last changed. Open a card to view it. The delete button on a card asks for confirmation first, and a deleted dashboard can't be restored.",
        ),
      },
      { kind: "h2", id: "create", text: x("สร้างแดชบอร์ดใหม่", "Creating a new one") },
      {
        kind: "steps",
        items: [
          x("กด **สร้างแดชบอร์ด** บนหน้ารายการ", "Choose **New dashboard** on the dashboards page."),
          x("เลือก **เลย์เอาต์** (ตารางด้านล่าง) ทุกกล่องเปลี่ยน ย้าย และปรับขนาดได้ภายหลัง", "Pick a **layout** (table below). Every box can be changed, moved and resized afterwards."),
          x("ตั้ง **ชื่อแดชบอร์ด** ถ้าเว้นว่างจะใช้ชื่อของเลย์เอาต์", "Enter a **Dashboard name**. If empty, the layout's name is used."),
          x("กด **สร้างแดชบอร์ด** ระบบเปิดแดชบอร์ดในโหมดแก้ไขทันที พร้อมกล่องที่เติมตัวชี้วัดของ workspace ให้แล้ว", "Choose **Create dashboard**. It opens straight in edit mode, with boxes already filled from the workspace's metrics."),
          x("ปรับกล่อง แล้วกด **บันทึก**", "Adjust the boxes, then choose **Save**."),
        ],
      },
      {
        kind: "table",
        head: [x("เลย์เอาต์", "Layout"), x("เหมาะกับ", "Good for")],
        rows: [
          [x("ภาพรวมผู้บริหาร", "Executive overview"), x("ตัวเลขสำคัญด้านซ้าย กราฟแนวโน้มด้านขวา เหมือนสไลด์รายงาน", "Headline numbers on the left, trends on the right, like a report slide.")],
          [x("ตาราง KPI", "KPI grid"), x("แผงตัวเลขหลายตัวพร้อมกัน", "A wall of numbers at once.")],
          [x("KPI + แนวโน้ม", "KPIs with trends"), x("ตัวเลขด้านบน กราฟด้านล่าง", "Numbers on top, trend charts below.")],
          [x("เริ่มจากว่าง", "Blank"), x("เริ่มจากหน้าว่างแล้วเพิ่มกล่องเอง", "Start empty and add boxes yourself.")],
        ],
      },
      {
        kind: "p",
        text: x(
          "แดชบอร์ดใหม่เริ่มที่ช่วงวันที่ตั้งแต่ต้นปีถึงวันนี้ เปลี่ยนได้ที่ปุ่มช่วงวันที่",
          "A new dashboard starts with the range from the beginning of this year to today. Change it with the date range button.",
        ),
      },
      { kind: "go", label: x("สร้างแดชบอร์ดใหม่", "Create a dashboard"), to: "new" },
    ],
  },
  {
    slug: "using",
    group: "guide",
    title: x("ใช้งานหน้าแดชบอร์ด", "Using a dashboard"),
    summary: x("ช่วงวันที่ ตัวเลข กราฟ ธีม ภาษา นำเสนอ และส่งออก", "Date range, numbers, charts, theme, language, presenting and exporting."),
    blocks: [
      { kind: "h2", id: "screen", text: x("ส่วนต่างๆ ของหน้า", "Parts of the page") },
      {
        kind: "table",
        head: [x("ส่วน", "Part"), x("อยู่ที่ไหน", "Where"), x("ใช้ทำอะไร", "What it does")],
        rows: [
          [x("แถบบน", "Top bar"), x("บนสุด", "Top"), x("สลับ workspace, เปิด Docs, สลับภาษา, เปลี่ยนธีม, เมนูบัญชี", "Switch workspace, open Docs, switch language, change the theme, account menu.")],
          [x("ช่วงวันที่", "Date range"), x("แถวเครื่องมือ ซ้ายสุด", "Toolbar, far left"), x("เลือกช่วงข้อมูลที่ทุกกล่องแสดง", "Picks the range every box shows.")],
          [x("แก้ไขเลย์เอาต์ / ส่งออก / นำเสนอ", "Edit layout / Export / Present"), x("แถวเครื่องมือ ขวาสุด", "Toolbar, far right"), x("เข้าโหมดแก้ไข ดาวน์โหลดไฟล์ หรือเปิดเต็มจอ", "Enter edit mode, download a file, or go full screen.")],
          [x("พื้นที่แดชบอร์ด", "Canvas"), x("ตรงกลาง", "Centre"), x("โลโก้ ชื่อ ช่วงข้อมูล กล่อง และข้อความท้ายหน้า ส่วนนี้คือสิ่งที่ถูกนำเสนอและส่งออก", "Logo, name, data range, boxes and footer. This is what gets presented and exported.")],
        ],
      },
      { kind: "h2", id: "range", text: x("เลือกช่วงวันที่", "Choosing the date range") },
      {
        kind: "p",
        text: x(
          "กดปุ่มช่วงวันที่ (มีลูกศรชี้ลง) ช่วงที่ใช้บ่อยกดแล้วใช้ทันที: ตั้งแต่ต้นปี, 3 เดือนล่าสุด, 12 เดือนล่าสุด, ปีที่แล้ว ทุกกล่องโหลดตัวเลขใหม่ตามช่วงที่เลือก และช่วงที่เลือกถูกบันทึกกับแดชบอร์ดทันที ไม่ต้องกดบันทึก",
          "Open the date range button (it has a down arrow). The common ranges apply at once: Year to date, Last 3 months, Last 12 months, Last year. Every box reloads for the chosen range, and the range is saved with the dashboard immediately, with no need to press Save.",
        ),
      },
      {
        kind: "steps",
        items: [
          x("เลือก **กำหนดเอง**", "Choose **Custom**."),
          x("ช่อง **วันที่เริ่มต้น** เปิดอยู่ก่อน จะเห็นวันของเดือนนั้น กดวันที่ต้องการ แล้วระบบพาไปเลือก **วันที่สิ้นสุด**", "The **Start date** is picked first, showing the days of its month. Click a day, then you move on to the **End date**."),
          x("จะเปลี่ยนเดือนหรือปี กดชื่อเดือน/ปีที่หัวปฏิทิน (มีลูกศรชี้ลง) เลือกปีจากรายการ เลือกเดือน แล้วกลับมาเลือกวัน", "To change month or year, click the month and year above the days (it has a down arrow), pick a year from the list, pick a month, then choose the day."),
          x("กด **ใช้ช่วงนี้**", "Choose **Apply**."),
        ],
      },
      {
        kind: "note",
        tone: "tip",
        text: x(
          "เลือกวันหลังวันนี้ไม่ได้ และวันสิ้นสุดไม่อยู่ก่อนวันเริ่มต้น ปีในโหมดภาษาไทยแสดงเป็น พ.ศ.",
          "Days after today can't be picked, and the end can't be before the start. Years show as Buddhist-era years in the Thai interface.",
        ),
      },
      { kind: "h2", id: "boxes", text: x("อ่านกล่องแต่ละแบบ", "Reading the boxes") },
      {
        kind: "list",
        items: [
          x("**ตัวเลข (KPI)** แสดงค่าเดียวของช่วงที่เลือก พร้อมป้ายเปรียบเทียบ **YoY** (เทียบช่วงเดียวกันของปีก่อน) หรือ **MoM** (เดือนล่าสุดเทียบเดือนก่อนหน้า) ลูกศรขึ้น/ลงบอกทิศทางไม่ใช่แค่สี ถ้าเทียบไม่ได้จะแสดง “–”", "**Number (KPI)** shows one value for the range, with a **YoY** badge (the same range last year) or **MoM** (latest month against the month before). An up or down arrow shows direction, not only colour. When it can't compare, it shows “–”."),
          x("**กราฟเส้น / กราฟพื้นที่ / กราฟแท่ง** แสดงรายเดือนตามช่วงที่เลือก วางเมาส์บนกราฟเพื่อดูค่าของแต่ละเดือน เดือนที่เหลือของปีอาจแสดงเป็นแผน", "**Line, area and column charts** show month by month for the range. Hover a chart to read each month. The rest of the year can show as plan."),
          x("**แท่งเปรียบเทียบ / กราฟโดนัท** เทียบตัวชี้วัดหลายตัวด้วยค่าเดียวต่อตัวของช่วงที่เลือก", "**Bar comparison and donut** compare several metrics with one value each for the range."),
          x("**กล่องข้อความ** ข้อความหรือรูปที่ผู้จัดทำใส่ไว้ ไม่ผูกกับตัวเลข", "**Text box** holds text or images someone typed in. It isn't tied to any number."),
        ],
      },
      {
        kind: "p",
        text: x(
          "ถ้ากล่องขึ้น “ไม่มีข้อมูลในช่วงนี้” ให้ขยายช่วงวันที่ ถ้าขึ้น “โหลดข้อมูลไม่สำเร็จ” กด **ลองอีกครั้ง**",
          "If a box says “No data in this range”, widen the date range. If it says “Couldn't load data”, choose **Retry**.",
        ),
      },
      { kind: "h2", id: "look", text: x("ธีมและภาษา", "Theme and language") },
      {
        kind: "list",
        items: [
          x("**ภาษา**: ปุ่มที่แถบบนสลับไทย/อังกฤษ ชื่อแดชบอร์ดและข้อความที่ตั้งไว้เก็บทั้งสองภาษา", "**Language**: the button in the top bar switches Thai and English. Dashboard names and notes are kept in both languages."),
          x("**ธีม**: ปุ่มจานสีที่แถบบนเลือก สว่าง มืด นีออนเรืองแสง กระจกสว่าง หรือกระจกมืด แล้วเลือกพื้นหลัง (เรียบ หรือรูปของคุณเอง JPG/PNG) สีเน้น และความแรงของเอฟเฟกต์ การตั้งค่าแยกตามธีมและเก็บในเบราว์เซอร์นี้", "**Theme**: the palette button in the top bar offers Light, Dark, Neon glow, Glass light and Glass dark, then a background (plain or your own JPG/PNG), an accent colour and the effect strength. Settings are kept per theme, in this browser."),
        ],
      },
      { kind: "h2", id: "present", text: x("นำเสนอ", "Presenting") },
      {
        kind: "p",
        text: x(
          "กด **นำเสนอ** เพื่อแสดงแดชบอร์ดเต็มจอ ซ่อนแถบเครื่องมือ ย้ายเมาส์ไปด้านบนกลางจอจะเห็นปุ่ม **ออกจากโหมดนำเสนอ** หรือกด **Esc** ถ้าเบราว์เซอร์ไม่อนุญาตโหมดเต็มจอ (เช่นเปิดใน iframe) จะแสดงเต็มหน้าต่างแทน",
          "Choose **Present** to show the dashboard full screen, without the toolbar. Move the mouse to the top centre to see **Exit presentation**, or press **Esc**. If the browser doesn't allow full screen (inside an iframe, for example), it fills the window instead.",
        ),
      },
      { kind: "h2", id: "export", text: x("ส่งออกเป็นไฟล์", "Exporting") },
      {
        kind: "p",
        text: x(
          "กด **ส่งออก** แล้วเลือก **ดาวน์โหลด PNG** หรือ **ดาวน์โหลด PDF** ไฟล์เป็นภาพของพื้นที่แดชบอร์ด (โลโก้ ชื่อ กล่อง ข้อความท้ายหน้า) ถ้าส่งออกไม่สำเร็จให้ลองอีกครั้ง หรือเลือก PNG",
          "Choose **Export**, then **Download PNG** or **Download PDF**. The file is a picture of the canvas (logo, name, boxes, footer). If the export fails, try again or choose PNG.",
        ),
      },
      { kind: "h2", id: "small", text: x("บนแท็บเล็ตและมือถือ", "On tablets and phones") },
      {
        kind: "p",
        text: x(
          "กล่องจัดเรียงเป็นแนวตั้งให้อัตโนมัติ ดู นำเสนอ และส่งออกได้ตามปกติ แต่การปรับเลย์เอาต์ (ลาก ย่อ ขยาย) ทำได้บนจอกว้างเท่านั้น",
          "Boxes stack automatically. Viewing, presenting and exporting work as usual, but arranging the layout (dragging and resizing) is for wide screens only.",
        ),
      },
    ],
  },
  {
    slug: "layout",
    group: "guide",
    title: x("ปรับแต่งเลย์เอาต์", "Customising the layout"),
    summary: x("ย้าย ปรับขนาด เพิ่มกล่อง และตั้งค่ากล่อง", "Move, resize, add and set up boxes."),
    blocks: [
      { kind: "h2", id: "edit", text: x("เข้าโหมดแก้ไข", "Entering edit mode") },
      {
        kind: "p",
        text: x(
          "กด **แก้ไขเลย์เอาต์** ที่แถวเครื่องมือ (แดชบอร์ดที่เพิ่งสร้างจะเปิดในโหมดนี้อยู่แล้ว) ในโหมดแก้ไข ชื่อแดชบอร์ดที่ด้านบนกลายเป็นช่องพิมพ์ และมีช่องพิมพ์ **ข้อความท้ายหน้า** ที่ด้านล่าง ใช้ใส่ที่มาของข้อมูลหรือหมายเหตุ",
          "Choose **Edit layout** in the toolbar (a dashboard you just created already opens in it). In edit mode the dashboard name at the top becomes a text field, and a **Footer text** field appears at the bottom for a data source or a remark.",
        ),
      },
      { kind: "h2", id: "move", text: x("ย้ายและปรับขนาด", "Moving and resizing") },
      {
        kind: "list",
        items: [
          x("**ย้าย**: จับกล่องตรงไหนก็ได้แล้วลาก (ไอคอนจุดที่มุมหัวกล่องบอกว่าลากได้) ปุ่มเล็กในกล่องไม่ใช่จุดลาก", "**Move**: grab a box anywhere and drag it (the grip icon in its header shows it can be carried). The small buttons inside a box don't start a drag."),
          x("**ปรับขนาด**: ลากขอบหรือมุมของกล่อง กล่องมีขนาดเล็กสุดที่ยังอ่านได้", "**Resize**: drag a box's edge or corner. A box has a smallest size that stays readable."),
          x("พื้นที่แบ่งเป็น 12 คอลัมน์ กล่องจะเรียงชิดกันและดันกล่องอื่นให้อัตโนมัติ", "The page is a 12-column grid. Boxes snap to it and push others out of the way."),
          x("เลย์เอาต์ที่บันทึกคือเลย์เอาต์จอกว้าง (1100 px ขึ้นไป) ส่วนแท็บเล็ตและมือถือจัดให้เองจากอันนี้", "The saved layout is the wide-screen one (1100 px and up). Tablet and phone layouts are derived from it."),
        ],
      },
      { kind: "h2", id: "add", text: x("เพิ่ม ทำสำเนา และลบกล่อง", "Adding, duplicating and removing") },
      {
        kind: "steps",
        items: [
          x("กด **เพิ่มกล่อง** แล้วเลือกชนิด: ตัวเลข (KPI), กราฟเส้น, กราฟพื้นที่, กราฟแท่ง, แท่งเปรียบเทียบ, กราฟโดนัท หรือกล่องข้อความ", "Choose **Add widget** and pick a type: Number (KPI), Line chart, Area chart, Column chart, Bar comparison, Donut chart or Text box."),
          x("กล่องใหม่ปรากฏบนแดชบอร์ด ลากไปวางและปรับขนาดได้", "The new box appears on the dashboard. Drag it into place and resize it."),
          x("ที่หัวกล่องมีเมนู **เมนูเพิ่มเติม** (จุดสามจุด): **ตั้งค่ากล่อง**, **ทำสำเนา**, **ลบกล่อง** ลบแล้วมีข้อความแจ้ง", "The box header has a **More actions** menu (three dots): **Widget settings**, **Duplicate**, **Remove**. A message confirms a removal."),
        ],
      },
      {
        kind: "note",
        tone: "tip",
        text: x(
          "ถ้า workspace ยังไม่มีตัวชี้วัด การเพิ่มกล่องตัวเลขหรือกราฟจะแจ้งให้ไปเพิ่มตัวชี้วัดก่อน กล่องข้อความใช้ได้เลย",
          "If the workspace has no metrics yet, adding a number or chart box tells you to add metrics first. A text box works right away.",
        ),
      },
      { kind: "h2", id: "settings", text: x("ตั้งค่ากล่อง", "Setting up a box") },
      {
        kind: "p",
        text: x(
          "เลือก **ตั้งค่ากล่อง** จากเมนูของกล่อง แผงตั้งค่าจะเปิดทางขวา บนจอกว้างแดชบอร์ดจะหดเข้ามาแทนที่จะถูกบัง ลากขอบแผงเพื่อปรับความกว้าง (ใช้ปุ่มลูกศรได้ ดับเบิลคลิกเพื่อคืนค่าเดิม) การเปลี่ยนค่าเห็นผลที่กล่องทันที",
          "Choose **Widget settings** from the box's menu. A panel opens on the right. On a wide screen the dashboard narrows instead of being covered. Drag the panel's edge to change its width (arrow keys work too; double-click to reset). Changes show on the box at once.",
        ),
      },
      {
        kind: "table",
        head: [x("การตั้งค่า", "Setting"), x("ทำอะไร", "What it does")],
        rows: [
          [x("แสดงเป็น / รูปแบบกราฟ", "Display as / Chart style"), x("เปลี่ยนชนิดกล่อง (ตัวเลข กราฟ ข้อความ) และรูปแบบของกราฟ", "Changes the box type (number, chart, text) and the style of a chart.")],
          [x("ชื่อ (ไทย) / ชื่อ (อังกฤษ)", "Title (Thai) / Title (English)"), x("หัวกล่อง ตั้งแยกสองภาษา", "The box title, set in both languages.")],
          [x("ตัวชี้วัด", "Metric"), x("ตัวเลขที่กล่องแสดง เลือกจากตัวชี้วัดของ workspace กราฟเพิ่มได้หลายตัว (1 เส้นต่อ 1 ตัว)", "The number the box shows, chosen from the workspace's metrics. A chart can take several (one line each).")],
          [x("รวมหลายเดือนแบบ", "Combine months by"), x("ผลรวม, ค่าล่าสุด หรือค่าเฉลี่ย เมื่อช่วงที่เลือกมีหลายเดือน", "Sum, Latest value or Average, when the range spans several months.")],
          [x("รูปแบบตัวเลข", "Number format"), x("ย่อ (321K), เต็ม (321,000), หน่วยล้าน (1.4) หรือเปอร์เซ็นต์", "Short (321K), Full (321,000), Millions (1.4) or Percent.")],
          [x("เปรียบเทียบกับ", "Compare with"), x("YoY, MoM หรือไม่เปรียบเทียบ (กล่องตัวเลข)", "YoY, MoM or none (number boxes).")],
          [x("สีกล่อง", "Colour"), x("กรมท่า, ฟ้า, เขียวมิ้นต์, พื้นขาว หรือโปร่งใส", "Navy, Sky, Mint, Plain or Clear.")],
          [x("ตัวเลือกของกราฟ", "Chart options"), x("แสดงเดือนที่เหลือของปีเป็นแผน, แสดงตัวเลขบนจุด (เมื่อมีตัวชี้วัดเดียว), เส้นโค้งมน, ซ้อนแท่งขึ้นไป (เมื่อมีตั้งแต่สองตัว)", "Show the rest of the year as plan, print values on points (one metric only), smooth lines, stack the columns (two or more metrics).")],
        ],
      },
      { kind: "h3", text: x("กล่องข้อความ", "The text box") },
      {
        kind: "p",
        text: x(
          "กล่องข้อความประกอบด้วยบล็อกที่เรียงต่อกัน เพิ่ม **ข้อความ** หรือ **รูป** แล้วเลื่อนขึ้น/ลง ทำสำเนา หรือลบแต่ละบล็อกได้ ข้อความตั้งฟอนต์ ขนาด น้ำหนัก สี และการจัดแนวได้ สีที่ตั้งชื่อไว้ (เขียว ส้ม แดง เทา) ปรับเฉดตามธีมให้อ่านออกเสมอ รูปรับ JPG, PNG หรือ SVG (รูปใหญ่ถูกย่ออัตโนมัติ) ใส่คำอธิบายรูปไว้สำหรับโปรแกรมอ่านหน้าจอ ส่วน **เลย์เอาต์ในกล่อง** ตั้งทิศทาง การจัดแนว ระยะห่าง และระยะขอบ",
          "A text box is a stack of blocks. Add **Text** or an **Image**, then move each block up or down, duplicate it, or remove it. Text has font, size, weight, colour and alignment. Named colours (green, orange, red, grey) adapt to the theme so they stay readable. Images can be JPG, PNG or SVG (big ones are shrunk automatically); add a description for screen readers. **Layout inside the box** sets direction, alignment, gap and padding.",
        ),
      },
      { kind: "h2", id: "save", text: x("บันทึกหรือยกเลิก", "Saving or discarding") },
      {
        kind: "list",
        items: [
          x("เมื่อมีการแก้ไข จะเห็น **ยังไม่ได้บันทึก** และปุ่มหลักเปลี่ยนเป็น **บันทึก** กดเพื่อเก็บและกลับไปโหมดดู", "After a change you see **Unsaved changes**, and the main button becomes **Save**. Choose it to keep the changes and return to viewing."),
          x("**ยกเลิกการแก้ไข** คืนแดชบอร์ดเป็นเวอร์ชันที่บันทึกล่าสุด", "**Discard** returns the dashboard to its last saved version."),
          x("ถ้ายังไม่ได้แก้อะไร ปุ่มหลักคือ **เสร็จ** ใช้ออกจากโหมดแก้ไข", "With nothing changed, the main button is **Done** and just leaves edit mode."),
          x("ถ้าปิดแท็บหรือออกจากหน้าตอนยังไม่ได้บันทึก เบราว์เซอร์จะเตือนก่อน", "If you close the tab or leave while changes are unsaved, the browser warns you first."),
        ],
      },
    ],
  },

  // ───────────────────────────── User flow ─────────────────────────────
  {
    slug: "flow",
    group: "flow",
    title: x("ตั้งแต่สร้างจนใช้งานได้", "From setup to use"),
    summary: x("เส้นทางทั้งหมดในแผนภาพเดียว", "The whole route in one diagram."),
    blocks: [
      {
        kind: "p",
        text: x(
          "เส้นทางตั้งแต่เข้าสู่ระบบครั้งแรก จนมีแดชบอร์ดที่ตัวเลขถูกต้องและพร้อมนำเสนอ แบ่งเป็นสามช่วง: ตั้งค่า (ทำครั้งเดียวต่อ product) สร้าง และใช้งาน ถ้าตัวเลขไม่ตรงกับต้นทาง ให้กลับไปแก้ที่ตัวชี้วัด",
          "The route from the first sign-in to a dashboard whose numbers are right and ready to present, in three phases: set up (once per product), build, and use. If the numbers don't match the source, go back and fix the metric.",
        ),
      },
      {
        kind: "diagram",
        id: "journey",
        caption: x("ลำดับตั้งแต่เข้าสู่ระบบจนนำเสนอ", "The order from sign-in to presenting"),
      },
      { kind: "h2", id: "steps", text: x("แต่ละขั้นตอน", "Each step") },
      {
        kind: "table",
        head: [x("ขั้นตอน", "Step"), x("ทำที่ไหน", "Where"), x("ผลลัพธ์", "Result")],
        rows: [
          [x("เข้าสู่ระบบ", "Sign in"), x("หน้า /login", "The /login page"), x("เข้าถึง workspace ได้", "You can open workspaces.")],
          [x("สร้าง workspace", "Create the workspace"), x("รายการ product ที่แถบบน", "The product list in the top bar"), x("มีพื้นที่ของ product ใหม่", "A space for the new product.")],
          [x("เชื่อมต่อแหล่งข้อมูล", "Connect the data source"), x("ตั้งค่า > แหล่งข้อมูล", "Settings > Data source"), x("ระบบรู้ว่าจะไปอ่านตัวเลขที่ไหน", "The system knows where to read numbers.")],
          [x("กำหนดตัวชี้วัด", "Define the metrics"), x("ตั้งค่า > ตัวชี้วัด", "Settings > Metrics"), x("มีตัวเลขที่เลือกใช้ในกล่องได้", "Numbers you can pick for boxes.")],
          [x("สร้างแดชบอร์ดจากเลย์เอาต์", "Create from a layout"), x("สร้างแดชบอร์ด", "New dashboard"), x("แดชบอร์ดพร้อมกล่องเริ่มต้น", "A dashboard with starting boxes.")],
          [x("ปรับเลย์เอาต์และกล่อง", "Adjust layout and boxes"), x("แก้ไขเลย์เอาต์", "Edit layout"), x("หน้าตาและตัวเลขตรงตามต้องการ แล้วบันทึก", "Looks and numbers as wanted, then saved.")],
          [x("ตัวเลขตรงไหม", "Are the numbers right"), x("เทียบกับไฟล์หรือระบบต้นทาง", "Compare with the source file or system"), x("ถ้าไม่ตรง กลับไปแก้ตัวชี้วัด", "If not, back to the metric.")],
          [x("นำเสนอ / ส่งออก", "Present / export"), x("แถวเครื่องมือ", "The toolbar"), x("เปิดเต็มจอ หรือได้ไฟล์ PNG / PDF", "Full screen, or a PNG / PDF file.")],
        ],
      },
      {
        kind: "note",
        tone: "tip",
        text: x(
          "ใช้ workspace ที่มีตัวชี้วัดอยู่แล้ว (เช่น Ai-BOX) ได้ข้ามขั้น สร้าง workspace, เชื่อมต่อ และกำหนดตัวชี้วัด",
          "With a workspace that already has metrics (Ai-BOX, for example) you can skip creating the workspace, connecting and defining the metrics.",
        ),
      },
    ],
  },
  {
    slug: "flow/metrics",
    group: "flow",
    title: x("สร้างตัวชี้วัด", "Setting up a metric"),
    summary: x("จากเลือกที่มาของตัวเลข ถึงทดสอบและบันทึก", "From choosing where the numbers come from, to testing and saving."),
    blocks: [
      {
        kind: "p",
        text: x(
          "ตัวชี้วัดคือหนึ่งตัวเลขรายเดือน ตอนสร้างจะเลือกที่มาก่อน แล้วชี้ว่าตัวเลขมาจากช่องหรือคอลัมน์ไหน ทดสอบให้เห็นว่าได้เลขอะไร แล้วจึงบันทึก ผู้ดูแลไม่ต้องเขียนโค้ด ทุกตัวเลือกเป็นการคลิกเลือกจากตัวอย่างไฟล์หรือคำตอบที่แสดงให้เห็น",
          "A metric is one number per month. You choose where it comes from, point to the field or column that makes it, test to see the numbers it gives, then save. No code is needed: every choice is a click on the sample file or answer shown to you.",
        ),
      },
      {
        kind: "diagram",
        id: "metric",
        caption: x("ขั้นตอนสร้างตัวชี้วัดหนึ่งตัว", "Setting up one metric"),
      },
      { kind: "h2", id: "api", text: x("ทางเลือก API", "The API route") },
      {
        kind: "steps",
        items: [
          x("ตั้ง **REST API** ที่แท็บแหล่งข้อมูลก่อน (ถ้ายังไม่ได้ตั้ง จะมีลิงก์ **ไปตั้งค่าการเชื่อมต่อ** ให้กด)", "Set up the **REST API** on the Data source tab first (if not yet, a **Set up connection** link takes you there)."),
          x("กด **สร้างตัวชี้วัด** แล้วเลือก **API**", "Choose **New metric**, then **API**."),
          x("ตั้งชื่อตัวชี้วัด เลือกกลุ่ม และเลือกชนิด: **ต่อเดือน** (นับในแต่ละเดือน รวมกันเมื่อเลือกช่วง) หรือ **ระดับ** (ยอดรวม ณ จุดเวลา แสดงค่าล่าสุด)", "Name the metric, pick a group, and choose its type: **Per month** (counted each month, summed over a range) or **Level** (a total at a point in time, showing the latest)."),
          x("กด **ดึงตัวอย่างจาก API** (หรือวางคำตอบ JSON ของ API เองจาก Postman หรือ curl) แล้วคลิกเลือก **ช่องข้อมูล** ที่ใช้คำนวณตัวเลข", "Choose **Get sample from API** (or paste a JSON answer from your own API, from Postman or curl), then click the **fields** that make the number."),
        ],
      },
      { kind: "h2", id: "excel", text: x("ทางเลือก Excel Online", "The Excel route") },
      {
        kind: "steps",
        items: [
          x("ตั้ง **Excel Online** ที่แท็บแหล่งข้อมูลก่อน", "Set up **Excel Online** on the Data source tab first."),
          x("กด **สร้างตัวชี้วัด** แล้วเลือก **Excel Online**", "Choose **New metric**, then **Excel Online**."),
          x("เลือก **Sheet** แล้วเลือก **คอลัมน์เดือน** (เช่น 2025-04, Apr 2025 หรือวันที่ของ Excel) ถ้าต้องการอ่านเฉพาะช่วงเซลล์ ใส่ในตัวเลือกเพิ่มเติม (เช่น A1:N40) แถวแรกต้องเป็นชื่อคอลัมน์", "Choose the **Sheet**, then the **Month column** (for example 2025-04, Apr 2025 or real Excel dates). To read only some cells, enter a range under More options (for example A1:N40). The first row must hold the column names."),
          x("คลิกเลือก **คอลัมน์ที่ใช้คำนวณตัวเลข** ตามลำดับที่ต้องการ เลือกอันเดียวใช้ตามนั้น เลือกหลายอันต้องบอกว่ารวมกันอย่างไร", "Click the **columns that make the number**, in the order you want. One is used as it is; with several, you say how to put them together."),
        ],
      },
      {
        kind: "table",
        head: [x("นำมารวมกันอย่างไร", "How to put them together"), x("ความหมาย", "Meaning")],
        rows: [
          [x("บวกกัน", "Add up"), x("A + B + C", "A + B + C")],
          [x("ลบ", "Subtract"), x("ตัวแรกลบตัวที่เหลือ (เลือกอย่างน้อยสองอัน)", "The first minus the rest (choose at least two).")],
          [x("เฉลี่ย", "Average"), x("ค่าเฉลี่ยของตัวที่เลือก", "The mean of the chosen ones.")],
          [x("ร้อยละ", "Percent"), x("ตัวแรก ÷ ตัวที่สอง × 100 (เลือกสองอันเท่านั้น) ร้อยละเป็นชนิด “ระดับ”", "First ÷ second × 100 (exactly two). A percentage is a “Level”.")],
        ],
      },
      { kind: "p", text: x("ใต้ตัวเลือกจะมีประโยคสูตรสั้นๆ เช่น “ตัวเลขของแต่ละเดือน = A − B − C” ให้ตรวจก่อนทดสอบ", "A short formula sentence under the choices, such as “Each month's number = A − B − C”, lets you check before testing.") },
      { kind: "h2", id: "test", text: x("ทดสอบก่อนบันทึก", "Testing before saving") },
      {
        kind: "p",
        text: x(
          "กด **ทดสอบ** ผลบอกเป็นประโยคธรรมดา: ✓ ถ้าเจอสิ่งที่เลือก และบรรทัดสีแดงบอกว่าผิดตรงไหนพร้อมรายการที่มีให้เลือก (เช่น “ไม่มี sheet ชื่อ … sheet ในไฟล์: …”, “หาคอลัมน์ … ไม่เจอ”) ด้านล่างมีตารางรายเดือนที่แสดงตัวเลขของแต่ละคอลัมน์และผลลัพธ์ แก้การตั้งค่าตามบรรทัดสีแดง แล้วทดสอบอีกครั้งจนขึ้น **ใช้ได้ บันทึกตัวชี้วัดเพื่อนำไปใช้** จึงกดบันทึก ถ้าแก้ตัวชี้วัดหลังทดสอบ ผลเดิมจะจางและมีข้อความให้ทดสอบใหม่",
          "Choose **Test**. The result is plain sentences: a ✓ when what you chose is found, and red lines saying what's wrong with the options that do exist (for example “There is no sheet named … Sheets in the file: …” or “Can't find the column …”). Below is a month-by-month table with each column's number and the result. Fix the settings the red lines point at, then test again until it says **Looks good. Save the metric to use it.**, then save. If you change the metric after a test, the old result fades and asks you to test again.",
        ),
      },
      {
        kind: "note",
        tone: "demo",
        text: x(
          "ในเวอร์ชันนี้การทดสอบอ่านไฟล์หรือคำตอบตัวอย่าง ไม่ใช่ไฟล์จริงของคุณ และแดชบอร์ดยังแสดงตัวเลขตัวอย่าง นักพัฒนาจะเปลี่ยนส่วนอ่านไฟล์เป็นการเรียกฝั่งเซิร์ฟเวอร์",
          "In this build the test reads a sample file or answer, not your real one, and dashboards still show sample numbers. A developer replaces the file reading with server calls.",
        ),
      },
      { kind: "go", label: x("เปิดแท็บตัวชี้วัด", "Open the Metrics tab"), to: "settings/metrics" },
    ],
  },
  {
    slug: "flow/dashboard",
    group: "flow",
    title: x("สถานะของแดชบอร์ด", "What you can do on a dashboard"),
    summary: x("เปิดดู แก้ไข นำเสนอ และส่งออก เชื่อมถึงกันอย่างไร", "How viewing, editing, presenting and exporting connect."),
    blocks: [
      {
        kind: "p",
        text: x(
          "แดชบอร์ดอยู่ในสถานะ **ดู** เป็นหลัก จากตรงนั้นเข้าโหมดแก้ไขหรือนำเสนอแล้วกลับมา หรือส่งออกเป็นไฟล์โดยไม่ออกจากหน้า",
          "A dashboard rests in **Viewing**. From there you enter edit or present mode and come back, or export a file without leaving the page.",
        ),
      },
      {
        kind: "diagram",
        id: "modes",
        caption: x("จากรายการแดชบอร์ดถึงการดู แก้ไข นำเสนอ และส่งออก", "From the dashboards list to viewing, editing, presenting and exporting"),
      },
      { kind: "h2", id: "modes", text: x("แต่ละสถานะ", "Each state") },
      {
        kind: "table",
        head: [x("สถานะ", "State"), x("เข้าอย่างไร", "How you get in"), x("ออกอย่างไร", "How you get out")],
        rows: [
          [x("รายการแดชบอร์ด", "Dashboards list"), x("เลือก workspace", "Choose a workspace."), x("เปิดการ์ด หรือสร้างใหม่", "Open a card, or create a new one.")],
          [x("เลือกเลย์เอาต์", "Layout picker"), x("สร้างแดชบอร์ด", "New dashboard."), x("กด สร้างแดชบอร์ด ระบบเปิดแดชบอร์ดที่สร้างขึ้นในโหมดแก้ไข", "Choose Create dashboard. The new dashboard opens in edit mode.")],
          [x("ดู", "Viewing"), x("เปิดการ์ดจากรายการ", "Open a card from the list."), x("แก้ไขเลย์เอาต์, นำเสนอ หรือกลับไปรายการ", "Edit layout, Present, or go back to the list.")],
          [x("แก้ไข", "Editing"), x("แก้ไขเลย์เอาต์ (หรือสร้างใหม่)", "Edit layout (or after creating)."), x("บันทึก หรือ ยกเลิกการแก้ไข แล้วกลับสู่โหมดดู", "Save or Discard, then back to Viewing.")],
          [x("นำเสนอ", "Presenting"), x("นำเสนอ", "Present."), x("กด Esc หรือ ออกจากโหมดนำเสนอ", "Press Esc or Exit presentation.")],
          [x("ไฟล์ PNG / PDF", "PNG / PDF file"), x("ส่งออก", "Export."), x("ดาวน์โหลดเสร็จ ยังอยู่ที่โหมดดู", "When the download finishes you are still in Viewing.")],
        ],
      },
    ],
  },
];

export function getDocPage(slug: string): DocPage | undefined {
  return docPages.find((p) => p.slug === slug);
}

export const docHref = (slug: string) => (slug ? `/docs/${slug}` : "/docs");
