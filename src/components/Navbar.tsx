import { Suspense } from "react";
import { connection } from "next/server";
import { NavbarClient } from "@/components/NavbarClient";
import { createClient } from "@/lib/supabase/server";

async function NavbarAuth() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <NavbarClient isAuthenticated={Boolean(user)} />;
}

export function Navbar() {
  return (
    <Suspense fallback={<NavbarClient isAuthenticated={false} />}>
      <NavbarAuth />
    </Suspense>
  );
}
