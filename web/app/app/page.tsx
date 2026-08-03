import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Dashboard from "@/components/dashboard/Dashboard";

export default async function AppPage() {
  const session = await auth();
  if (!session?.user?.email) redirect("/login");

  return (
    <Dashboard
      email={session.user.email}
      name={session.user.name ?? session.user.email.split("@")[0]}
      image={session.user.image ?? null}
    />
  );
}
