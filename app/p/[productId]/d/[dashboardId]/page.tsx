import { notFound } from "next/navigation";
import { DashboardScreen } from "@/components/dashboard/dashboard-screen";
import { getProduct } from "@/lib/products/registry";

export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string; dashboardId: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { productId, dashboardId } = await params;
  const { edit } = await searchParams;
  if (!getProduct(productId)) notFound();
  return <DashboardScreen productId={productId} dashboardId={dashboardId} startEditing={edit === "1"} />;
}
