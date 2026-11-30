import { Braces, FileSpreadsheet, FlaskConical, type LucideIcon } from "lucide-react";
import type { SourceType } from "@/lib/schema/connection";

/**
 * Icon per connection method (UI icons: lucide). Microsoft and Excel logos are not used:
 * Simple Icons doesn't carry them, and we don't draw brand logos by hand (docs/DESIGN-SYSTEM.md).
 */
export const sourceIcon: Record<SourceType, LucideIcon> = {
  mock: FlaskConical,
  rest: Braces,
  excel: FileSpreadsheet,
};
