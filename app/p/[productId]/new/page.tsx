import { notFound } from "next/navigation";
import { NewDashboard } from "@/components/dashboard/new-dashboard";
import { getProduct } from "@/lib/products/registry";

export default async function NewDashboardPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  if (!getProduct(productId)) notFound();
  return <NewDashboard productId={productId} />;
}
