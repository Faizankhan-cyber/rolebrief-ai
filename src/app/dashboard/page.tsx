import { Suspense } from "react";
import { connection } from "next/server";
import { AuthenticatedDashboard } from "@/components/dashboard/AuthenticatedDashboard";
import { GuestDashboard } from "@/components/dashboard/GuestDashboard";
import { createClient } from "@/lib/supabase/server";

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return <GuestDashboard />;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <AuthenticatedDashboard
      userId={user.id}
      userEmail={user.email ?? "Signed-in user"}
      initialRole={profile?.role ?? null}
    />
  );
}

export default function DashboardPage() {
  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-zinc-950 px-6 py-12 text-zinc-50 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -z-0 h-[420px] w-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <Suspense
        fallback={
          <div className="relative z-10 mx-auto w-full max-w-5xl text-sm text-zinc-400">
            Loading dashboard...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </main>
  );
}
