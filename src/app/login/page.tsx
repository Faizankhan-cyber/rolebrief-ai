"use client";

import { Suspense, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "login" | "signup";

function getCallbackErrorMessage(errorParam: string | null): string | null {
  if (!errorParam) return null;
  if (errorParam === "auth_callback_failed") {
    return "Authentication failed or was cancelled. Please try again.";
  }
  return errorParam;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryError = getCallbackErrorMessage(searchParams.get("error"));
  const roleParam = searchParams.get("role");
  const nextDashboardPath = roleParam
    ? `/dashboard?role=${encodeURIComponent(roleParam)}`
    : "/dashboard";
  const callbackRedirectUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextDashboardPath)}`
      : "";

  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isOAuthLoading, setIsOAuthLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isSignUp = mode === "signup";
  const isBusy = isLoading || isOAuthLoading;
  const displayedError = errorMessage ?? queryError;

  function handleModeChange(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage(null);
    setSuccessMessage(null);
    setConfirmPassword("");
  }

  async function handleGitHubSignIn() {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsOAuthLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "github",
        options: {
          redirectTo: callbackRedirectUrl,
        },
      });

      if (error) {
        setErrorMessage(error.message);
        setIsOAuthLoading(false);
      }
    } catch {
      setErrorMessage("Unable to start GitHub sign-in. Please try again.");
      setIsOAuthLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (isSignUp) {
      if (password.length < 6) {
        setErrorMessage("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage("Passwords do not match.");
        return;
      }
    }

    setIsLoading(true);

    try {
      const supabase = createClient();

      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: callbackRedirectUrl,
          },
        });

        if (error) {
          setErrorMessage(error.message);
          return;
        }

        if (data.session) {
          setSuccessMessage("Account created. Redirecting to dashboard...");
          router.push(nextDashboardPath);
          router.refresh();
          return;
        }

        setSuccessMessage("Check your email to confirm your account.");
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setErrorMessage(error.message);
        return;
      }

      setSuccessMessage("Signed in. Redirecting to dashboard...");
      router.push(nextDashboardPath);
      router.refresh();
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-6 shadow-xl backdrop-blur-sm sm:p-8">
      <div className="mb-5 flex justify-center">
        <Logo />
      </div>

      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight text-white">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          {isSignUp
            ? "Start receiving AI updates tailored to your role."
            : "Log in to access your role-based AI briefings."}
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Authentication mode"
        className="mt-6 grid grid-cols-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={!isSignUp}
          onClick={() => handleModeChange("login")}
          disabled={isBusy}
          className={`rounded-lg py-2 text-xs font-medium transition-colors ${
            !isSignUp
              ? "bg-zinc-800 text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          Log In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isSignUp}
          onClick={() => handleModeChange("signup")}
          disabled={isBusy}
          className={`rounded-lg py-2 text-xs font-medium transition-colors ${
            isSignUp
              ? "bg-zinc-800 text-white shadow-sm"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          Create Account
        </button>
      </div>

      <button
        type="button"
        onClick={handleGitHubSignIn}
        disabled={isBusy}
        className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-xl border border-zinc-700/80 bg-zinc-950/90 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-zinc-600 hover:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className="h-4 w-4 shrink-0"
        >
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
          />
        </svg>
        {isOAuthLoading ? "Redirecting to GitHub..." : "Continue with GitHub"}
      </button>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-zinc-800/80" />
        <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          or continue with email
        </span>
        <div className="h-px flex-1 bg-zinc-800/80" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-medium text-zinc-300"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            disabled={isBusy}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-xs font-medium text-zinc-300"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            required
            minLength={6}
            disabled={isBusy}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
          />
        </div>

        {isSignUp && (
          <div>
            <label
              htmlFor="confirm-password"
              className="block text-xs font-medium text-zinc-300"
            >
              Confirm Password
            </label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              disabled={isBusy}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 w-full rounded-xl border border-zinc-800 bg-zinc-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:opacity-60"
            />
          </div>
        )}

        {displayedError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
          >
            {displayedError}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-300"
          >
            {successMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={isBusy}
          className="mt-2 flex w-full items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-zinc-950 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading
            ? isSignUp
              ? "Creating account..."
              : "Logging in..."
            : isSignUp
              ? "Create Account"
              : "Log In"}
        </button>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-zinc-950 px-6 py-20 text-zinc-50">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -z-0 h-[380px] w-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-500/10 blur-3xl"
      />

      <Suspense
        fallback={
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-8 text-center text-sm text-zinc-400">
            Loading...
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}
