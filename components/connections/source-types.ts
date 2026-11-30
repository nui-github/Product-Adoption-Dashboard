import { Braces, FileSpreadsheet, FlaskConical, Webhook, Workflow, type LucideIcon } from "lucide-react";
import type { SourceType } from "@/lib/schema/connection";

/** Icon per connection method (UI icons: lucide). */
export const sourceIcon: Record<SourceType, LucideIcon> = {
  mock: FlaskConical,
  rest: Braces,
  graphql: Workflow,
  file: FileSpreadsheet,
  webhook: Webhook,
};
