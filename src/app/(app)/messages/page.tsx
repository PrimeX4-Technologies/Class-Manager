import type { Metadata } from "next";
import { MessagesView } from "@/features/messages/MessagesView";

export const metadata: Metadata = { title: "Messages" };

export default function Page() {
  return <MessagesView />;
}