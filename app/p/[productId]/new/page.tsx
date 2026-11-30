import { NewDashboard } from "@/components/dashboard/new-dashboard";
import { WorkspaceGate } from "@/components/workspaces/workspace-gate";

export default async function NewDashboardPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return (
    <WorkspaceGate productId={productId}>
      <NewDashboard productId={productId} />
    </WorkspaceGate>
  );
}
