import { redirect } from "next/navigation";

export const metadata = { title: "Requests" };

export default function AdminRequestsPage() {
  redirect("/admin/feedback");
}
