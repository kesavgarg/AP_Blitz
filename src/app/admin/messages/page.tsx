import { redirect } from "next/navigation";

export const metadata = { title: "Messages" };

export default function AdminMessagesPage() {
  redirect("/workspace/announcements");
}
