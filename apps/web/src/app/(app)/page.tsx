import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export default async function DashboardPage() {
  await requireUser();
  redirect("/seguimientos/index.html#sistemas");
}
