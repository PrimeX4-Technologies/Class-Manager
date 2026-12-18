import type { Metadata } from "next";
import { ClassDetail } from "@/features/classes/ClassDetail";

export const metadata: Metadata = { title: "Class" };

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ClassDetail slug={slug} />;
}
