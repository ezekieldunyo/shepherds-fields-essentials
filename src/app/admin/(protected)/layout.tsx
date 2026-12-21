import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";
import { site } from "@/lib/site";

// Waits for the login check, so nobody else sees even an empty admin page.
export const instant = false;

/** Every page and action below also calls `requireAdmin` itself. */
export default async function ProtectedLayout({
  children,
}: LayoutProps<"/admin">) {
  await requireAdmin();
  return (
    <>
      <header className="bg-brand text-white">
        <div className="mx-auto flex h-12 max-w-2xl items-center px-4">
          <Link href="/admin" className="truncate font-bold">
            {site.name}
          </Link>
        </div>
      </header>
      {/* Room at the bottom for the fixed menu. */}
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-4 pb-28">
        {children}
      </main>
      <AdminNav />
    </>
  );
}
