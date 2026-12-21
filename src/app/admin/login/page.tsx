import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { card } from "@/components/ui/styles";
import { getAdmin } from "@/lib/auth";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Log in" };

// Waits for the login check, so there's nothing to show before it.
export const instant = false;

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-10">
      <p className="text-center font-semibold text-brand">{site.name}</p>
      <h1 className="mb-6 text-center text-2xl font-bold text-brand">
        Admin login
      </h1>
      <div className={card}>
        <LoginForm />
      </div>
    </main>
  );
}
