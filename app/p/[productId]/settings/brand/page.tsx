import { BrandSettings } from "@/components/branding/brand-settings";
import { WorkspaceGate } from "@/components/workspaces/workspace-gate";

export default async function BrandPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return (
    <WorkspaceGate productId={productId}>
      <BrandSettings productId={productId} />
    </WorkspaceGate>
  );
}
