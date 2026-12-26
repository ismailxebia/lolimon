import type { Metadata } from "next";
import Studio from "@/components/Studio";

export const metadata: Metadata = { title: "Studio Tokoh" };

export default function Page() {
  return <Studio />;
}
