import { notFound } from "next/navigation";
import { DocsShell } from "@/components/docs/docs-shell";
import { docPages, getDocPage } from "@/lib/docs/content";

/** /docs, /docs/workspace, /docs/flow/metrics … The pages and their text are in lib/docs/content.ts. */
export function generateStaticParams() {
  return docPages.map((p) => ({ slug: p.slug ? p.slug.split("/") : [] }));
}

export default async function DocsPage({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug } = await params;
  const page = getDocPage((slug ?? []).join("/"));
  if (!page) notFound();
  return <DocsShell page={page} />;
}
