import { WorkspaceGate } from "@/components/workspaces/workspace-gate";
import { WorkspaceSettings } from "@/components/workspaces/workspace-settings";

export default async function WorkspacePage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return (
    <WorkspaceGate productId={productId}>
      <WorkspaceSettings productId={productId} />
    </WorkspaceGate>
  );
}
