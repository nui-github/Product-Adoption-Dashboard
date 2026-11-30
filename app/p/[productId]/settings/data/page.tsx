import { DataSourceSettings } from "@/components/connections/data-source-settings";
import { WorkspaceGate } from "@/components/workspaces/workspace-gate";

export default async function DataSourcePage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return (
    <WorkspaceGate productId={productId}>
      <DataSourceSettings productId={productId} />
    </WorkspaceGate>
  );
}
