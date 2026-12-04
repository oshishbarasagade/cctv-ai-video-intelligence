import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/store/auth";
import { supabase, googleAuthAvailable } from "@/lib/supabase";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/misc";
import { Play } from "lucide-react";

// Shared read-only demo account — pre-loaded with an analyzed sample video.
const DEMO_EMAIL = "demo@subli.app";
const DEMO_PASSWORD = "SubliDemo2026!";

export function Login() {
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);

  const tryDemo = async () => {
    setError("");
    setDemoBusy(true);
    try {
      try {
        await login(DEMO_EMAIL, DEMO_PASSWORD);
      } catch {
        // First visit — create the shared demo account, then continue.
        await signup("Demo User", DEMO_EMAIL, DEMO_PASSWORD);
      }
      // Make sure there's a pre-analyzed sample to explore.
      try {
        const { data } = await api.get<{ projects: unknown[] }>("/projects");
        if (!data.projects?.length) await api.post("/demo/seed");
      } catch {
        /* seeding is best-effort */
      }
      navigate("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setDemoBusy(false);
    }
  };

  const continueWithGoogle = async () => {
    setError("");
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) setError(error.message);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const user =
        mode === "login"
          ? await login(email, password)
          : await signup(name, email, password);
      navigate(user.onboarding_completed ? "/dashboard" : "/onboarding");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2">
          <img src="/brand-logo.png" alt="Subli" className="h-9 w-9 drop-shadow-[0_0_12px_rgba(225,29,72,0.4)]" />
          <span className="text-xl font-bold tracking-tight">Subli</span>
        </Link>

        <div className="rounded-xl border border-line bg-surface p-6 shadow-card">
          <h1 className="text-xl font-semibold">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {mode === "login"
              ? "Sign in to continue to Subli."
              : "Start analyzing video in seconds."}
          </p>

          <div className="mt-4 rounded-lg bg-bg px-3 py-2 text-xs text-muted">
            Secure sign-in powered by Supabase. New here? Use “Create one” below.
          </div>

          {googleAuthAvailable && (
            <>
              <button
                onClick={continueWithGoogle}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface py-2.5 text-sm font-medium hover:bg-bg"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
                  <path fill="#EA4335" d="M12 4.75c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.46 14.97.5 12 .5A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 6.68 9.14 4.75 12 4.75z" />
                </svg>
                Continue with Google
              </button>
              <div className="my-4 flex items-center gap-3 text-xs text-muted">
                <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
              </div>
            </>
          )}

          <form onSubmit={submit} className="mt-5 space-y-3">
            {mode === "signup" && (
              <Input
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
            <Input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              type="password"
              placeholder="Password"
              value={password}
              minLength={6}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="text-sm text-danger">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy && <Spinner />}
              {mode === "login" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>

          <button
            onClick={tryDemo}
            disabled={demoBusy || busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-danger/40 bg-danger/5 py-2.5 text-sm font-semibold text-danger transition hover:bg-danger/10 disabled:opacity-60"
          >
            {demoBusy ? <Spinner /> : <Play className="h-4 w-4" />}
            Try the live demo
          </button>
          <p className="mt-1.5 text-center text-xs text-muted">
            No sign-up — explore a pre-analyzed sample instantly.
          </p>

          <p className="mt-4 text-center text-sm text-muted">
            {mode === "login" ? "No account? " : "Already have an account? "}
            <button
              className="font-medium text-ink hover:underline"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
              }}
            >
              {mode === "login" ? "Create one" : "Sign in"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
