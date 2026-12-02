"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppHeader } from "@/components/app/app-header";
import { docGroups, docHref, docPages, type DocPage } from "@/lib/docs/content";
import { useI18n } from "@/lib/i18n/provider";
import { useLastProductId } from "@/lib/products/last-product";
import { cn } from "@/lib/utils";
import { DocBlocks } from "./doc-blocks";

/**
 * The docs page: the app's top bar, a menu of pages (guides, then the user-flow pages), the page itself,
 * an "On this page" list on wide screens and previous/next links. Text lives in lib/docs/content.ts.
 */
export function DocsShell({ page }: { page: DocPage }) {
  const { t, l } = useI18n();
  const productId = useLastProductId();
  const index = docPages.findIndex((p) => p.slug === page.slug);
  const prev = docPages[index - 1];
  const next = docPages[index + 1];
  const headings = page.blocks.flatMap((b) => (b.kind === "h2" ? [{ id: b.id, text: l(b.text) }] : []));
  const group = docGroups.find((g) => g.id === page.group)!;

  return (
    <>
      <AppHeader productId={productId} />
      <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-10 2xl:grid-cols-[14rem_minmax(0,1fr)_12rem]">
        <nav aria-label={t("docs.menu")} className="mb-8 grid content-start gap-5 lg:sticky lg:top-20 lg:mb-0 lg:max-h-[calc(100svh-6rem)] lg:self-start lg:overflow-y-auto">
          {docGroups.map((g) => (
            <div key={g.id} className="grid gap-1.5">
              <p className="px-2.5 text-xs font-semibold text-muted-foreground">{t(g.label)}</p>
              <ul className="flex flex-wrap gap-1 lg:grid">
                {docPages
                  .filter((p) => p.group === g.id)
                  .map((p) => (
                    <li key={p.slug}>
                      <Link
                        href={docHref(p.slug)}
                        aria-current={p.slug === page.slug ? "page" : undefined}
                        className={cn(
                          "block rounded-md px-2.5 py-1.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                          p.slug === page.slug ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        {l(p.title)}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>

        <article className="min-w-0 max-w-4xl">
          <p className="text-sm text-muted-foreground">
            {t("docs.title")} / {t(group.label)}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{l(page.title)}</h1>
          <p className="mt-2 mb-8 max-w-3xl text-lg text-muted-foreground">{l(page.summary)}</p>

          <DocBlocks blocks={page.blocks} />

          <nav aria-label={t("docs.menu")} className="mt-12 grid gap-3 border-t pt-6 sm:grid-cols-2">
            {prev ? (
              <Link href={docHref(prev.slug)} className="grid gap-0.5 rounded-xl border p-4 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <ChevronLeft className="size-3.5" aria-hidden /> {t("docs.prev")}
                </span>
                <span className="font-medium">{l(prev.title)}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={docHref(next.slug)} className="grid gap-0.5 rounded-xl border p-4 text-right outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 sm:col-start-2">
                <span className="flex items-center justify-end gap-1 text-xs text-muted-foreground">
                  {t("docs.next")} <ChevronRight className="size-3.5" aria-hidden />
                </span>
                <span className="font-medium">{l(next.title)}</span>
              </Link>
            )}
          </nav>
        </article>

        {headings.length > 1 && (
          <aside className="hidden 2xl:block">
            <nav aria-label={t("docs.onThisPage")} className="sticky top-20 grid gap-2">
              <p className="text-xs font-semibold text-muted-foreground">{t("docs.onThisPage")}</p>
              <ul className="grid gap-1.5 border-l pl-3 text-sm">
                {headings.map((h) => (
                  <li key={h.id}>
                    <a href={`#${h.id}`} className="text-muted-foreground outline-none hover:text-foreground focus-visible:text-foreground">
                      {h.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>
        )}
      </main>
    </>
  );
}
