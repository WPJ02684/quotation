import { redirect } from "next/navigation";
import AppHeader from "@/components/AppHeader";
import { getSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/login");
  return (
    <>
      <AppHeader user={session} />
      <main className="main">{children}</main>
    </>
  );
}
