import type { Metadata } from "next";
import Studio from "@/components/Studio";

export const metadata: Metadata = { title: "Studio Monster & Tokoh" };

export default function Page() {
  return <Studio />;
}
