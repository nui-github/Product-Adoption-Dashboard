/**
 * SIMULATED reading of a connection, for the Metrics editor and the Data tab: what the Excel file or the API
 * would hand back. In this build it is the stand-in from lib/data/mock/samples.ts and nothing leaves the browser.
 * A developer replaces these two functions with calls to a route handler that really reads the file / calls the API
 * (docs/DATA-CONNECTIONS.md); the editor and the tests use their results unchanged.
 */
import { mockApiResponse, mockWorkbook, type Workbook } from "@/lib/data/mock/samples";
import type { ProductConnection } from "@/lib/schema/connection";
import { isConnectionReady } from "@/lib/connections/validate";

export class NotConnectedError extends Error {
  constructor(readonly type: "rest" | "excel") {
    super(`${type} connection is not set up`);
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The worksheets of the connected Excel file, with their cells. */
export async function readWorkbook(productId: string, connection: ProductConnection): Promise<Workbook> {
  if (!isConnectionReady(connection, "excel")) throw new NotConnectedError("excel");
  await wait(450);
  const book = mockWorkbook(productId);
  return { ...book, fileName: connection.excel.fileName.trim() || book.fileName };
}

/** What the REST connection answers with. */
export async function readApiAnswer(productId: string, connection: ProductConnection): Promise<unknown> {
  if (!isConnectionReady(connection, "rest")) throw new NotConnectedError("rest");
  await wait(450);
  return mockApiResponse(productId);
}
