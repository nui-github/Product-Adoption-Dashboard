import { notFound } from "next/navigation";
import { BrandSettings } from "@/components/branding/brand-settings";
import { getProduct } from "@/lib/products/registry";

export default async function BrandPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  if (!getProduct(productId)) notFound();
  return <BrandSettings productId={productId} />;
}
