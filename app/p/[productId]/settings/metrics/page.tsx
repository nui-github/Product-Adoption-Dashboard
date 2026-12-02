import { MetricSettings } from "@/components/metrics/metric-settings";
import { WorkspaceGate } from "@/components/workspaces/workspace-gate";

export default async function MetricsPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  return (
    <WorkspaceGate productId={productId}>
      <MetricSettings productId={productId} />
    </WorkspaceGate>
  );
}
