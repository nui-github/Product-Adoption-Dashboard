import { DashboardList } from "@/components/dashboard/dashboard-list";
import { WorkspaceGate } from "@/components/workspaces/workspace-gate";

export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return (
    <WorkspaceGate productId={productId}>
      <DashboardList productId={productId} />
    </WorkspaceGate>
  );
}
