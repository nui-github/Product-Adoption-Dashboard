"use client";

import Link from "next/link";
import { ArrowRight, FlaskConical, Lightbulb } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DocBlock } from "@/lib/docs/content";
import { useI18n } from "@/lib/i18n/provider";
import { useLastProductId } from "@/lib/products/last-product";
import { cn } from "@/lib/utils";
import { FlowDiagram } from "./flow-diagrams";

/** **bold** marks the labels shown on screen. Nothing else is interpreted: docs text is never HTML. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") ? (
          <strong key={i} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

/** Renders a docs page's blocks. Headings get ids so the "On this page" list can link to them. */
export function DocBlocks({ blocks }: { blocks: DocBlock[] }) {
  const { t, l } = useI18n();
  const productId = useLastProductId();

  return (
    <div className="grid gap-5">
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "h2":
            return (
              <h2 key={i} id={b.id} className="mt-4 scroll-mt-20 border-b pb-2 text-xl font-semibold">
                {l(b.text)}
              </h2>
            );
          case "h3":
            return (
              <h3 key={i} className="mt-1 text-base font-semibold">
                {l(b.text)}
              </h3>
            );
          case "p":
            return (
              <p key={i} className="max-w-3xl leading-7 text-foreground/90">
                <Rich text={l(b.text)} />
              </p>
            );
          case "steps":
            return (
              <ol key={i} className="grid max-w-3xl gap-3">
                {b.items.map((item, n) => (
                  <li key={n} className="flex gap-3 leading-7 text-foreground/90">
                    <span aria-hidden className="tabular mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {n + 1}
                    </span>
                    <span className="min-w-0">
                      <Rich text={l(item)} />
                    </span>
                  </li>
                ))}
              </ol>
            );
          case "list":
            return (
              <ul key={i} className="grid max-w-3xl list-disc gap-2 pl-5 leading-7 text-foreground/90 marker:text-muted-foreground">
                {b.items.map((item, n) => (
                  <li key={n}>
                    <Rich text={l(item)} />
                  </li>
                ))}
              </ul>
            );
          case "note": {
            const demo = b.tone === "demo";
            const Icon = demo ? FlaskConical : Lightbulb;
            return (
              <aside
                key={i}
                className={cn(
                  "flex max-w-3xl gap-3 rounded-xl border p-4 text-sm leading-6",
                  demo ? "border-transparent bg-(--badge-yellow-bg) text-(--badge-yellow-fg)" : "border-primary/25 bg-primary/5",
                )}
              >
                <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
                <p className="min-w-0">
                  <span className="font-semibold">{t(demo ? "docs.demo" : "docs.tip")}: </span>
                  <Rich text={l(b.text)} />
                </p>
              </aside>
            );
          }
          case "table":
            return (
              <div key={i} className="max-w-3xl overflow-x-auto rounded-xl border">
                <table className="w-full min-w-[30rem] text-left text-sm">
                  <thead className="bg-muted/60 text-xs text-muted-foreground">
                    <tr>
                      {b.head.map((h, n) => (
                        <th key={n} scope="col" className="px-3 py-2 font-medium">
                          {l(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((row, r) => (
                      <tr key={r} className="border-t align-top">
                        {row.map((cell, n) => (
                          <td key={n} className={cn("px-3 py-2 leading-6", n === 0 ? "font-medium" : "text-foreground/90")}>
                            <Rich text={l(cell)} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "go":
            return (
              <div key={i}>
                <Button variant="outline" nativeButton={false} render={<Link href={`/p/${productId}/${b.to}`.replace(/\/$/, "")} />}>
                  {l(b.label)} <ArrowRight />
                </Button>
              </div>
            );
          case "diagram":
            return (
              <figure key={i} className="grid min-w-0 gap-2">
                <FlowDiagram id={b.id} />
                <figcaption className="text-sm text-muted-foreground">{l(b.caption)}</figcaption>
              </figure>
            );
        }
      })}
    </div>
  );
}
