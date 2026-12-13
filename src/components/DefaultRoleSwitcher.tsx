"use client";

import { useState, useTransition, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { updateDefaultRole } from "@/app/dashboard/actions";
import { SUPPORTED_ROLES } from "@/lib/roles";

export type DefaultRoleSwitcherProps = {
  currentRole: string;
};

export function DefaultRoleSwitcher({ currentRole }: DefaultRoleSwitcherProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState(currentRole);
  const [isPending, startTransition] = useTransition();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const nextRole = event.target.value;
    if (!nextRole || nextRole === selectedRole) return;

    const previousRole = selectedRole;
    setSelectedRole(nextRole);
    setStatusMessage(null);
    setErrorMessage(null);

    startTransition(async () => {
      const result = await updateDefaultRole(nextRole);
      if (result.error) {
        setSelectedRole(previousRole);
        setErrorMessage(result.error);
        return;
      }

      setStatusMessage("Saved");
      router.push("/dashboard");
      router.refresh();
    });
  }

  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-1.5 sm:w-auto sm:items-end">
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <label
          htmlFor="default-role-select"
          className="shrink-0 text-xs font-medium text-zinc-400"
        >
          Default role
        </label>
        <select
          id="default-role-select"
          value={selectedRole}
          onChange={handleChange}
          disabled={isPending}
          className="min-h-10 min-w-0 max-w-full flex-1 rounded-xl border border-zinc-800 bg-zinc-900/90 px-3 py-2 text-xs font-medium text-zinc-100 transition-colors hover:border-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
        >
          {selectedRole === "" && (
            <option value="" disabled>
              Choose a role
            </option>
          )}
          {SUPPORTED_ROLES.map((role) => (
            <option key={role.id} value={role.id} className="bg-zinc-950 text-zinc-100">
              {role.label}
            </option>
          ))}
        </select>

        {isPending && (
          <span
            role="status"
            className="text-xs font-medium text-zinc-400"
          >
            Saving...
          </span>
        )}
        {!isPending && statusMessage && (
          <span
            role="status"
            className="text-xs font-medium text-emerald-300"
          >
            {statusMessage}
          </span>
        )}
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs text-red-300">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
