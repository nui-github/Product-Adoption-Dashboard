"use client";

import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DiagramId } from "@/lib/docs/content";
import { useI18n } from "@/lib/i18n/provider";
import type { Locale } from "@/lib/i18n/dictionaries";
import type { LocalizedText } from "@/lib/schema/dashboard";
import { cn } from "@/lib/utils";
import { DiagramViewer } from "./diagram-viewer";

/**
 * The docs' user-flow diagrams, drawn as inline SVG with the rules of the diagram-design skill: shape says what a node is
 * (oval start/end, rectangle step, diamond decision), right-angle connectors with rounded corners (r = 8), a gap between every
 * label and its line, one attach point per connector, the 4px grid, at most two accent items. Colours are the app's tokens
 * (never hex), so the diagrams follow the theme. Each diagram is also a figure with a title and description for screen readers.
 */

const x = (th: string, en: string): LocalizedText => ({ th, en });
type Say = (text: LocalizedText) => string;

const STEP = "fill-card stroke-foreground/45";
const FOCAL = "fill-primary/10 stroke-primary";

/** Width of an arrow label's mask: Latin is mono capitals, Thai is plain sans. A little generous on purpose. */
const labelWidth = (text: string, locale: Locale) => Math.ceil(([...text].length * (locale === "th" ? 7.4 : 6.8) + 12) / 4) * 4;

/** Arrowheads. Each diagram has its own pair of ids; the expanded copy in the dialog uses the same ones (identical markers). */
function Defs({ id }: { id: string }) {
  return (
    <defs>
      <marker id={`${id}-m`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
        <polygon points="0 0, 8 3, 0 6" className="fill-muted-foreground" />
      </marker>
      <marker id={`${id}-a`} markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
        <polygon points="0 0, 8 3, 0 6" className="fill-primary" />
      </marker>
    </defs>
  );
}

function Frame({ id, w, h, title, desc, children }: { id: string; w: number; h: number; title: string; desc: string; children: React.ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div className="relative min-w-0 rounded-xl border bg-card">
      <div className="overflow-x-auto p-3 sm:p-4">
        <svg
          role="img"
          aria-labelledby={`${id}-title ${id}-desc`}
          viewBox={`0 0 ${w} ${h}`}
          className="mx-auto block h-auto w-full"
          style={{ minWidth: Math.round(w * 0.8), maxWidth: w }}
        >
          <title id={`${id}-title`}>{title}</title>
          <desc id={`${id}-desc`}>{desc}</desc>
          <Defs id={id} />
          {children}
        </svg>
      </div>
      <Button variant="ghost" size="icon-sm" className="absolute top-2 right-2 p-0" aria-label={t("docs.expand")} title={t("docs.expand")} onClick={() => setOpen(true)}>
        <Maximize2 className="block" />
      </Button>
      {open && (
        <DiagramViewer open={open} onOpenChange={setOpen} title={title} w={w} h={h}>
          <Defs id={id} />
          {children}
        </DiagramViewer>
      )}
    </div>
  );
}

function Arrow({ id, d, accent, dashed }: { id: string; d: string; accent?: boolean; dashed?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      strokeWidth={1.25}
      strokeDasharray={dashed ? "5 4" : undefined}
      className={accent ? "stroke-primary" : "stroke-muted-foreground"}
      markerEnd={`url(#${id}-${accent ? "a" : "m"})`}
    />
  );
}

/** A label on its own opaque mask, kept off the line by the caller (6-10px). `at` is the mask's centre, left or right edge. */
function Label({ text, locale, y, at, align = "center", accent }: { text: string; locale: Locale; y: number; at: number; align?: "center" | "start" | "end"; accent?: boolean }) {
  const w = labelWidth(text, locale);
  const left = align === "center" ? at - w / 2 : align === "start" ? at : at - w;
  return (
    <g>
      <rect x={left} y={y} width={w} height={16} rx={2} className="fill-card" />
      <text
        x={left + w / 2}
        y={y + 12}
        textAnchor="middle"
        className={cn(
          accent ? "fill-primary" : "fill-muted-foreground",
          locale === "th" ? "text-xs font-medium" : "font-mono text-[10px] tracking-wider uppercase",
        )}
      >
        {text}
      </text>
    </g>
  );
}

function Node({
  x: left,
  y: top,
  w,
  h,
  shape = "step",
  focal,
  title,
  sub,
  mono,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  shape?: "step" | "start" | "decision";
  focal?: boolean;
  title: string;
  sub?: string;
  mono?: boolean;
}) {
  const cx = left + w / 2;
  const cy = top + h / 2;
  const look = focal ? FOCAL : STEP;
  return (
    <g>
      {shape === "decision" ? (
        <>
          <polygon points={`${cx},${top} ${left + w},${cy} ${cx},${top + h} ${left},${cy}`} className="fill-card" />
          <polygon points={`${cx},${top} ${left + w},${cy} ${cx},${top + h} ${left},${cy}`} strokeWidth={focal ? 1.5 : 1} className={look} />
        </>
      ) : (
        <>
          <rect x={left} y={top} width={w} height={h} rx={shape === "start" ? h / 2 : 6} className="fill-card" />
          <rect x={left} y={top} width={w} height={h} rx={shape === "start" ? h / 2 : 6} strokeWidth={focal ? 1.5 : 1} className={look} />
        </>
      )}
      <text x={cx} y={sub ? cy - 1 : cy + 5} textAnchor="middle" className="fill-foreground text-[13px] font-semibold">
        {title}
      </text>
      {sub && (
        <text x={cx} y={cy + 15} textAnchor="middle" className={cn("fill-muted-foreground text-[11px]", mono && "font-mono")}>
          {sub}
        </text>
      )}
    </g>
  );
}

type LegendItem = { kind: "start" | "step" | "decision" | "focal" | "solid" | "dashed"; text: string };

/** The legend is a strip under the diagram, never inside it. */
function Legend({ id, y, w, items, locale, title }: { id: string; y: number; w: number; items: LegendItem[]; locale: Locale; title: string }) {
  let cursor = 24;
  const cy = y + 24;
  return (
    <g>
      <line x1={24} x2={w - 24} y1={y} y2={y} className="stroke-border" strokeWidth={1} />
      <text x={24} y={cy - 12} className="fill-muted-foreground font-mono text-[10px] tracking-wider uppercase">
        {locale === "th" ? "" : title}
      </text>
      {items.map((item) => {
        const x0 = cursor;
        const textW = Math.ceil([...item.text].length * (locale === "th" ? 7 : 6.2));
        const symbolW = item.kind === "solid" || item.kind === "dashed" ? 28 : 20;
        cursor += symbolW + 8 + textW + 28;
        return (
          <g key={item.text}>
            {item.kind === "start" && <rect x={x0} y={cy - 5} width={20} height={10} rx={5} className={STEP} />}
            {item.kind === "step" && <rect x={x0} y={cy - 5} width={20} height={10} rx={2} className={STEP} />}
            {item.kind === "decision" && <polygon points={`${x0 + 10},${cy - 6} ${x0 + 20},${cy} ${x0 + 10},${cy + 6} ${x0},${cy}`} className={STEP} />}
            {item.kind === "focal" && <rect x={x0} y={cy - 5} width={20} height={10} rx={2} strokeWidth={1.5} className={FOCAL} />}
            {(item.kind === "solid" || item.kind === "dashed") && (
              <line x1={x0} x2={x0 + 28} y1={cy} y2={cy} strokeWidth={1.25} strokeDasharray={item.kind === "dashed" ? "5 4" : undefined} className="stroke-muted-foreground" markerEnd={`url(#${id}-m)`} />
            )}
            <text x={x0 + symbolW + 8} y={cy + 4} className="fill-muted-foreground text-xs">
              {item.text}
            </text>
          </g>
        );
      })}
    </g>
  );
}

// ───────────────────────────── 1. From sign-in to presenting ─────────────────────────────

function Journey({ say, locale }: { say: Say; locale: Locale }) {
  const id = "docs-journey";
  const W = 600;
  const H = 764;
  const nx = 120; // node left edge
  const nw = 280;
  const cx = nx + nw / 2;
  const row = (i: number) => 24 + i * 84; // top of the i-th rectangle

  const phases = [
    { top: row(1), bottom: row(3) + 52, label: x("ตั้งค่า (ครั้งเดียว)", "Set up (once)") },
    { top: row(4), bottom: row(5) + 52, label: x("สร้าง", "Build") },
    { top: 528, bottom: 700, label: x("ใช้งาน", "Use") },
  ];

  return (
    <Frame
      id={id}
      w={W}
      h={H}
      title={say(x("ตั้งแต่เข้าสู่ระบบจนนำเสนอ", "From sign-in to presenting"))}
      desc={say(
        x(
          "แผนภาพลำดับ: เข้าสู่ระบบ สร้าง workspace เชื่อมต่อแหล่งข้อมูล กำหนดตัวชี้วัด สร้างแดชบอร์ด ปรับเลย์เอาต์ แล้วตรวจว่าตัวเลขตรงกับต้นทาง ถ้าไม่ตรงกลับไปแก้ตัวชี้วัด ถ้าตรงจึงนำเสนอหรือส่งออก",
          "Flow chart: sign in, create a workspace, connect the data source, define the metrics, create a dashboard, adjust the layout, then check the numbers against the source. If they differ, go back to the metrics; if they match, present or export.",
        ),
      )}
    >
      {/* connectors first, so they sit behind the boxes */}
      {[0, 1, 2, 3, 4].map((i) => (
        <Arrow key={i} id={id} d={`M${cx} ${row(i) + 52} V${row(i + 1)}`} />
      ))}
      <Arrow id={id} d={`M${cx} ${row(5) + 52} V528`} />
      <Arrow id={id} d={`M${cx} 616 V648`} />
      {/* "no": back to the metrics */}
      <Arrow id={id} accent d={`M${nx} 572 H96 Q88 572 88 564 V${row(3) + 26 + 8} Q88 ${row(3) + 26} 96 ${row(3) + 26} H${nx}`} />
      <Label text={say(x("ไม่", "No"))} locale={locale} at={80} align="end" y={422} accent />
      <Label text={say(x("ใช่", "Yes"))} locale={locale} at={cx + 8} align="start" y={624} />

      {/* phases, to the right of the boxes */}
      {phases.map((p) => (
        <g key={p.top}>
          <line x1={432} x2={432} y1={p.top} y2={p.bottom} strokeWidth={1.25} className="stroke-muted-foreground/60" />
          <text x={444} y={p.top + 12} className="fill-muted-foreground text-xs font-medium">
            {say(p.label)}
          </text>
        </g>
      ))}

      <Node x={nx} y={row(0)} w={nw} h={52} shape="start" title={say(x("เข้าสู่ระบบด้วย Microsoft", "Sign in with Microsoft"))} sub="/login" mono />
      <Node x={nx} y={row(1)} w={nw} h={52} title={say(x("สร้าง workspace", "Create a workspace"))} sub={say(x("จากรายการ product ที่แถบบน", "From the product list in the top bar"))} />
      <Node x={nx} y={row(2)} w={nw} h={52} title={say(x("เชื่อมต่อแหล่งข้อมูล", "Connect the data source"))} sub="/p/{id}/settings/data" mono />
      <Node x={nx} y={row(3)} w={nw} h={52} title={say(x("กำหนดตัวชี้วัด", "Define the metrics"))} sub="/p/{id}/settings/metrics" mono />
      <Node x={nx} y={row(4)} w={nw} h={52} title={say(x("สร้างแดชบอร์ดจากเลย์เอาต์", "Create a dashboard from a layout"))} sub="/p/{id}/new" mono />
      <Node x={nx} y={row(5)} w={nw} h={52} title={say(x("ปรับเลย์เอาต์และกล่อง", "Adjust the layout and boxes"))} sub={say(x("แก้ไขเลย์เอาต์ แล้วบันทึก", "Edit layout, then Save"))} />
      <Node x={nx} y={528} w={nw} h={88} shape="decision" focal title={say(x("ตัวเลขตรงกับต้นทางไหม", "Numbers match the source?"))} />
      <Node x={nx} y={648} w={nw} h={52} shape="start" title={say(x("นำเสนอหรือส่งออก", "Present or export"))} sub={say(x("เต็มจอ หรือไฟล์ PNG / PDF", "Full screen, or a PNG / PDF file"))} />

      <Legend
        id={id}
        y={724}
        w={W}
        locale={locale}
        title="Legend"
        items={[
          { kind: "start", text: say(x("เริ่ม / จบ", "Start / end")) },
          { kind: "step", text: say(x("ขั้นตอน", "Step")) },
          { kind: "focal", text: say(x("จุดตัดสินใจ", "Decision")) },
        ]}
      />
    </Frame>
  );
}

// ───────────────────────────── 2. Setting up a metric ─────────────────────────────

function MetricFlow({ say, locale }: { say: Say; locale: Locale }) {
  const id = "docs-metric";
  const W = 680;
  const H = 664;

  return (
    <Frame
      id={id}
      w={W}
      h={H}
      title={say(x("สร้างตัวชี้วัดหนึ่งตัว", "Setting up one metric"))}
      desc={say(
        x(
          "แผนภาพลำดับ: เริ่มสร้างตัวชี้วัด เลือกว่าตัวเลขมาจาก API หรือ Excel เลือกช่องหรือคอลัมน์ ทดสอบ ถ้าไม่ผ่านให้แก้การตั้งค่าแล้วทดสอบใหม่ ถ้าผ่านจึงบันทึก",
          "Flow chart: start a metric, choose whether the numbers come from an API or Excel, pick the fields or columns, run the test. If it fails, change the settings and test again; if it passes, save.",
        ),
      )}
    >
      {/* A → source decision */}
      <Arrow id={id} d="M320 76 V108" />
      {/* decision → API (left) and Excel (right) */}
      <Arrow id={id} d="M200 152 H168 Q160 152 160 160 V244" />
      <Arrow id={id} d="M440 152 H472 Q480 152 480 160 V244" />
      <Label text="API" locale="en" at={168} align="start" y={206} />
      <Label text="Excel" locale="en" at={488} align="start" y={206} />
      {/* both → test */}
      <Arrow id={id} d="M160 296 V316 Q160 324 168 324 H280 Q288 324 288 332 V344" />
      <Arrow id={id} d="M480 296 V316 Q480 324 472 324 H360 Q352 324 352 332 V344" />
      {/* test → passes? */}
      <Arrow id={id} d="M320 396 V428" />
      {/* yes → save */}
      <Arrow id={id} d="M320 516 V548" />
      <Label text={say(x("ใช่", "Yes"))} locale={locale} at={328} align="start" y={524} />
      {/* no → change the settings → test again */}
      <Arrow id={id} d="M440 472 H480" />
      <Label text={say(x("ไม่", "No"))} locale={locale} at={460} y={448} />
      <Arrow id={id} d="M560 446 V378 Q560 370 552 370 H420" />
      <Label text={say(x("ทดสอบใหม่", "Test again"))} locale={locale} at={490} y={346} />

      <Node x={220} y={24} w={200} h={52} shape="start" title={say(x("สร้างตัวชี้วัด", "Create a metric"))} />
      <Node x={200} y={108} w={240} h={88} shape="decision" title={say(x("ตัวเลขมาจากไหน", "Source of the numbers?"))} />
      <Node x={50} y={244} w={220} h={52} title={say(x("เลือกช่องข้อมูลของ API", "Pick the API fields"))} sub={say(x("คลิกจากตัวอย่างคำตอบ", "Click them in the sample answer"))} />
      <Node x={370} y={244} w={220} h={52} title={say(x("เลือก Sheet และคอลัมน์", "Pick sheet and columns"))} sub={say(x("บวก ลบ เฉลี่ย หรือร้อยละ", "Add, subtract, average, percent"))} />
      <Node x={220} y={344} w={200} h={52} title={say(x("ทดสอบ", "Run the test"))} sub={say(x("ดูตัวเลขรายเดือนที่ได้", "See the numbers it gives"))} />
      <Node x={200} y={428} w={240} h={88} shape="decision" focal title={say(x("ผ่านไหม", "Test passes?"))} />
      <Node x={480} y={446} w={160} h={52} title={say(x("แก้การตั้งค่า", "Change the settings"))} sub={say(x("ตามบรรทัดสีแดง", "As the red lines say"))} />
      <Node x={220} y={548} w={200} h={52} shape="start" title={say(x("บันทึกตัวชี้วัด", "Save the metric"))} sub={say(x("กล่องเลือกใช้ได้", "Boxes can use it"))} />

      <Legend
        id={id}
        y={624}
        w={W}
        locale={locale}
        title="Legend"
        items={[
          { kind: "start", text: say(x("เริ่ม / จบ", "Start / end")) },
          { kind: "step", text: say(x("ขั้นตอน", "Step")) },
          { kind: "decision", text: say(x("ทางแยก", "Choice")) },
          { kind: "focal", text: say(x("ด่านที่ต้องผ่าน", "Gate to pass")) },
        ]}
      />
    </Frame>
  );
}

// ───────────────────────────── 3. What you can do on a dashboard ─────────────────────────────

function Modes({ say, locale }: { say: Say; locale: Locale }) {
  const id = "docs-modes";
  const W = 800;
  const H = 440;

  return (
    <Frame
      id={id}
      w={W}
      h={H}
      title={say(x("สถานะของแดชบอร์ด", "Dashboard states"))}
      desc={say(
        x(
          "แผนภาพสถานะ: จากรายการแดชบอร์ดเปิดดู หรือสร้างใหม่ผ่านการเลือกเลย์เอาต์ จากสถานะดูเข้าโหมดแก้ไขแล้วบันทึกหรือยกเลิกเพื่อกลับ เข้าโหมดนำเสนอแล้วกด Esc เพื่อกลับ หรือส่งออกเป็นไฟล์ PNG หรือ PDF",
          "State diagram: open a dashboard from the list, or create one through the layout picker. From viewing, enter edit mode and save or discard to come back, enter present mode and press Esc to come back, or export a PNG or PDF file.",
        ),
      )}
    >
      {/* list → viewing */}
      <Arrow id={id} d="M220 200 H300" />
      <Label text={say(x("เปิด", "Open"))} locale={locale} at={260} y={176} />
      {/* list → picker → viewing */}
      <Arrow id={id} d="M130 232 V296" />
      <Label text={say(x("สร้างใหม่", "New"))} locale={locale} at={138} align="start" y={256} />
      <Arrow id={id} d="M220 328 H352 Q360 328 360 320 V232" />
      <Label text={say(x("สร้าง", "Create"))} locale={locale} at={288} y={304} />
      {/* viewing ⇄ editing */}
      <Arrow id={id} d="M360 168 V104" />
      <Label text={say(x("แก้ไขเลย์เอาต์", "Edit layout"))} locale={locale} at={352} align="end" y={128} />
      <Arrow id={id} d="M420 104 V168" />
      <Label text={say(x("บันทึก / ยกเลิก", "Save / Discard"))} locale={locale} at={428} align="start" y={128} />
      {/* viewing ⇄ presenting */}
      <Arrow id={id} d="M480 188 H580" />
      <Label text={say(x("นำเสนอ", "Present"))} locale={locale} at={530} y={164} />
      <Arrow id={id} d="M580 212 H480" />
      <Label text="Esc" locale="en" at={530} y={220} />
      {/* viewing → file (leaves the app) */}
      <Arrow id={id} dashed d="M420 232 V320 Q420 328 428 328 H580" />
      <Label text={say(x("ส่งออก", "Export"))} locale={locale} at={504} y={304} />

      <Node x={300} y={40} w={180} h={64} title={say(x("แก้ไข", "Editing"))} sub={say(x("ลาก ย่อ ขยาย ตั้งค่ากล่อง", "Drag, resize, set up boxes"))} />
      <Node x={40} y={168} w={180} h={64} title={say(x("รายการแดชบอร์ด", "Dashboards list"))} sub="/p/{id}" mono />
      <Node x={300} y={168} w={180} h={64} focal title={say(x("ดู", "Viewing"))} sub="/p/{id}/d/{id}" mono />
      <Node x={580} y={168} w={180} h={64} title={say(x("นำเสนอ", "Presenting"))} sub={say(x("เต็มจอ", "Full screen"))} />
      <Node x={40} y={296} w={180} h={64} title={say(x("เลือกเลย์เอาต์", "Layout picker"))} sub="/p/{id}/new" mono />
      <Node x={580} y={296} w={180} h={64} title={say(x("ไฟล์ที่ดาวน์โหลด", "Downloaded file"))} sub="PNG / PDF" mono />

      <Legend
        id={id}
        y={392}
        w={W}
        locale={locale}
        title="Legend"
        items={[
          { kind: "focal", text: say(x("สถานะที่ใช้เป็นหลัก", "Where it rests")) },
          { kind: "step", text: say(x("สถานะอื่น", "Other state")) },
          { kind: "solid", text: say(x("ทำในแอป", "In the app")) },
          { kind: "dashed", text: say(x("ออกจากแอป (ดาวน์โหลด)", "Leaves the app (download)")) },
        ]}
      />
    </Frame>
  );
}

export function FlowDiagram({ id }: { id: DiagramId }) {
  const { l, locale } = useI18n();
  if (id === "journey") return <Journey say={l} locale={locale} />;
  if (id === "metric") return <MetricFlow say={l} locale={locale} />;
  return <Modes say={l} locale={locale} />;
}
