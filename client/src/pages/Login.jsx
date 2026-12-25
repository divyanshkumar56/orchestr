import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Crown,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mail,
  Megaphone,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { errMsg } from "../api/client";
import { firstName } from "../utils/format";
import { Wordmark } from "../components/Logo";
import { Select, Spinner } from "../components/ui";

const DEMO_PASSWORD = "password123";

const DEMO_ACCOUNTS = [
  {
    id: "demo-student",
    role: "Student",
    email: "student@orchestr.edu",
    icon: GraduationCap,
    tone: "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30",
    hoverBorder: "hover:border-emerald-500/40",
  },
  {
    id: "demo-organizer",
    role: "Organizer",
    email: "organizer@orchestr.edu",
    icon: Megaphone,
    tone: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
    hoverBorder: "hover:border-amber-500/40",
  },
  {
    id: "demo-incharge",
    role: "In-Charge",
    email: "incharge@orchestr.edu",
    icon: ShieldCheck,
    tone: "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30",
    hoverBorder: "hover:border-sky-500/40",
  },
  {
    id: "demo-dean",
    role: "Dean",
    email: "dean@orchestr.edu",
    icon: BadgeCheck,
    tone: "bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30",
    hoverBorder: "hover:border-indigo-500/40",
  },
  {
    id: "demo-admin",
    role: "Admin",
    email: "admin@orchestr.edu",
    icon: Crown,
    tone: "bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30",
    hoverBorder: "hover:border-rose-500/40",
  },
];

export default function Login() {
  const { user, login, signup } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [busy, setBusy] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "student",
    department: "",
  });

  if (user) return <Navigate to="/" replace />;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function finish(promise, key) {
    setBusy(key);
    try {
      const u = await promise();
      toast.success(`Welcome, ${firstName(u.name)}!`);
      navigate("/", { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(null);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    finish(() => (mode === "login" ? login(form.email, form.password) : signup(form)), "form");
  }

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-carbon-950">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(560px circle at 50% 42%, rgba(255,255,255,0.035), transparent 70%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse 68% 62% at 50% 42%, black 12%, transparent 78%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 68% 62% at 50% 42%, black 12%, transparent 78%)",
        }}
      />

      {/* Top minimal nav */}
      <header className="relative z-10 mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/" className="flex items-center">
          <Wordmark size="lg" />
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 transition hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to overview
        </Link>
      </header>

      {/* Centered auth card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16 pt-4">
        <div className="w-full max-w-[430px] animate-fade-up">
          <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-carbon-900 p-7 shadow-card sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-zinc-500/50 to-transparent"
            />
            <h1 className="font-display text-2xl font-bold tracking-tight text-zinc-100">
              {mode === "login" ? "Sign in to Orchestr" : "Create your account"}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              {mode === "login"
                ? "Enter your campus credentials to continue."
                : "Students and club organizers can self-register."}
            </p>

            {/* Segmented mode switch */}
            <div className="mt-6 grid grid-cols-2 rounded-lg border border-zinc-800 bg-carbon-950 p-1">
              {["login", "signup"].map((m) => (
                <button
                  key={m}
                  id={`tab-${m}`}
                  type="button"
                  onClick={() => setMode(m)}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-all ${
                    mode === m
                      ? "bg-carbon-800 text-zinc-100 shadow-sm"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {m === "login" ? "Sign in" : "Sign up"}
                </button>
              ))}
            </div>

            <form key={mode} onSubmit={handleSubmit} className="mt-6 space-y-4 animate-page-enter">
              {mode === "signup" && (
                <div>
                  <label className="label" htmlFor="signup-name">
                    Full name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="signup-name"
                      className="input pl-9"
                      required
                      value={form.name}
                      onChange={set("name")}
                      placeholder="Ananya Sharma"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="label" htmlFor="auth-email">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="auth-email"
                    type="email"
                    className="input pl-9"
                    required
                    value={form.email}
                    onChange={set("email")}
                    placeholder="you@orchestr.edu"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="auth-password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                  <input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    className="input pl-9 pr-10"
                    required
                    minLength={6}
                    value={form.password}
                    onChange={set("password")}
                    placeholder="••••••••"
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-200"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === "signup" && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label" htmlFor="signup-role">
                      Role
                    </label>
                    <Select
                      id="signup-role"
                      value={form.role}
                      onChange={(nextRole) => setForm((f) => ({ ...f, role: nextRole }))}
                      options={[
                        {
                          value: "student",
                          label: "Student",
                          sublabel: "Browse & register",
                          icon: GraduationCap,
                        },
                        {
                          value: "organizer",
                          label: "Organizer",
                          sublabel: "Book venues & scan QR",
                          icon: Megaphone,
                        },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="label" htmlFor="signup-dept">
                      Department
                    </label>
                    <input
                      id="signup-dept"
                      className="input"
                      value={form.department}
                      onChange={set("department")}
                      placeholder="e.g. CSE, ECE, BBA"
                    />
                  </div>
                </div>
              )}

              <button
                id="auth-submit"
                type="submit"
                disabled={Boolean(busy)}
                className="btn btn-primary w-full py-2.5"
              >
                {busy === "form" ? <Spinner /> : <ArrowRight className="h-4 w-4" />}
                {mode === "login" ? "Sign in" : "Create account"}
              </button>
            </form>
          </div>

          {/* Role-colored Quick Access bar (Sign in only) */}
          {mode === "login" && (
            <div className="mt-6">
              <div className="mb-3 flex items-center gap-3">
                <span className="h-px flex-1 bg-zinc-800" />
                <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-zinc-500">
                  Quick access
                </p>
                <span className="h-px flex-1 bg-zinc-800" />
              </div>
              <div className="grid grid-cols-5 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    id={acc.id}
                    type="button"
                    disabled={Boolean(busy)}
                    onClick={() => finish(() => login(acc.email, DEMO_PASSWORD), acc.email)}
                    className={`flex flex-col items-center gap-2 rounded-xl border border-zinc-800 bg-carbon-900 px-1 py-2.5 text-[11px] font-medium text-zinc-300 shadow-card transition hover:bg-carbon-850 hover:text-zinc-100 disabled:opacity-50 ${acc.hoverBorder}`}
                    title={acc.email}
                  >
                    <span className={`rounded-lg p-1.5 ${acc.tone}`}>
                      {busy === acc.email ? (
                        <Spinner className="h-3.5 w-3.5" />
                      ) : (
                        <acc.icon className="h-3.5 w-3.5" />
                      )}
                    </span>
                    {acc.role}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
