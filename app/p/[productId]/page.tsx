import { notFound } from "next/navigation";
import { DashboardList } from "@/components/dashboard/dashboard-list";
import { getProduct } from "@/lib/products/registry";

export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  if (!getProduct(productId)) notFound();
  return <DashboardList productId={productId} />;
}
