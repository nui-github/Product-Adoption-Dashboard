import { notFound } from "next/navigation";
import { DataSourceSettings } from "@/components/connections/data-source-settings";
import { getProduct } from "@/lib/products/registry";

export default async function DataSourcePage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  if (!getProduct(productId)) notFound();
  return <DataSourceSettings productId={productId} />;
}
