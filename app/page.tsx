import { redirect } from "next/navigation";
import { DEFAULT_PRODUCT_ID } from "@/lib/products/default";

export default function Home() {
  redirect(`/p/${DEFAULT_PRODUCT_ID}`);
}
