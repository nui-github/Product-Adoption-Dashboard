import { DashboardScreen } from "@/components/dashboard/dashboard-screen";
import { WorkspaceGate } from "@/components/workspaces/workspace-gate";

export default async function DashboardPage({
  params,
  searchParams,
}: {
  params: Promise<{ productId: string; dashboardId: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { productId, dashboardId } = await params;
  const { edit } = await searchParams;
  return (
    <WorkspaceGate productId={productId}>
      <DashboardScreen productId={productId} dashboardId={dashboardId} startEditing={edit === "1"} />
    </WorkspaceGate>
  );
}
