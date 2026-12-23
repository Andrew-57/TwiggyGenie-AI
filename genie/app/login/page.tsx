"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { apiFetch, setToken } from "@/lib/api";
import { EASE_OUT, SPRING_SNAPPY } from "@/components/MotionPrimitives";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    city: "Bengaluru",
    diet: "veg",
    allergens: "",
    default_budget: 500,
  });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const switchMode = (next: "login" | "signup") => {
    setMode(next);
    setError("");
    setSuccess("");
    setFieldErrors({});
  };

  const quickDemo = async (role: "customer" | "admin" | "developer") => {
    setLoading(true);
    setError("");
    setSuccess("");
    setFieldErrors({});
    try {
      const data = await apiFetch<{ token: string }>("/api/eval/token", {
        method: "POST",
        body: JSON.stringify({
          diet: "veg",
          allergens: ["peanut"],
          city: "Bengaluru",
          budget: 500,
          role,
        }),
      });
      setToken(data.token);
      setSuccess("Signed in successfully. Redirecting...");
      router.push(role === "admin" ? "/admin" : role === "developer" ? "/developer" : "/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    const email = form.email.trim();
    if (!email || !email.includes("@") || !email.split("@")[1]?.includes(".")) {
      errs.email = "Please enter a valid email address.";
    }
    if (mode === "signup") {
      if (!form.name.trim()) errs.name = "Full name is required.";
      if (form.password.length < 6) errs.password = "Password must be at least 6 characters.";
      if (form.password !== form.confirmPassword) errs.confirmPassword = "Passwords do not match.";
    } else if (!form.password) {
      errs.password = "Please enter your password.";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!validate()) {
      setError(
        mode === "login"
          ? "Please check your email and password."
          : "Please fix the highlighted fields to create your account."
      );
      return;
    }

    setLoading(true);
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login"
          ? { email: form.email.trim(), password: form.password }
          : {
              email: form.email.trim(),
              password: form.password,
              name: form.name.trim(),
              city: form.city,
              diet: form.diet,
              allergens: form.allergens
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              default_budget: form.default_budget,
            };
      const data = await apiFetch<{ token: string; user: { role: string } }>(path, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setToken(data.token);
      if (typeof window !== "undefined" && rememberMe) {
        localStorage.setItem("twiggy_remember", "1");
      }
      setSuccess(mode === "login" ? "Signed in successfully." : "Account created successfully.");
      router.push(data.user.role === "admin" ? "/admin" : data.user.role === "developer" ? "/developer" : "/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-background text-primary-text overflow-x-hidden">
      {/* LEFT SIDE: BRANDING & SHOWCASE */}
      <section
        aria-label="Twiggy Genie brand showcase"
        className="lg:col-span-6 relative min-h-[280px] lg:min-h-screen flex flex-col justify-between p-6 sm:p-8 lg:p-12 overflow-hidden bg-primary-text"
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-primary-hover via-primary-text to-[#2B1538]"
        />
        <div
          aria-hidden="true"
          className="aurora-blob pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-secondary/35 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="aurora-blob-alt pointer-events-none absolute -bottom-24 right-0 w-80 h-80 rounded-full bg-accent/25 blur-3xl"
        />

        {/* Branding */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="relative z-10 flex items-center gap-3"
        >
          <motion.div
            whileHover={{ rotate: 12, scale: 1.08 }}
            transition={SPRING_SNAPPY}
            className="float-gentle w-11 h-11 rounded-xl bg-gradient-to-br from-primary to-secondary text-white flex items-center justify-center shadow-lg border border-white/20"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </motion.div>
          <div>
            <p className="font-display font-bold text-lg text-white leading-tight">Twiggy Genie</p>
            <p className="text-xs font-semibold text-accent-container">AI Food Concierge</p>
          </div>
        </motion.div>

        {/* Hero Copy */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12, duration: 0.5, ease: EASE_OUT }}
          className="relative z-10 max-w-lg flex flex-col gap-4 pt-8"
        >
          <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-accent text-on-accent text-xs font-semibold w-fit shadow-sm">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            Allergen-Safe &amp; Budget-Aware
          </span>

          <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[44px] lg:leading-[52px] tracking-tight text-white">
            Your cravings, our intelligence.
          </h1>

          <p className="text-sm sm:text-base text-primary-container leading-relaxed">
            Discover dishes tailored to your dietary preferences, enforce allergen exclusions automatically, and order
            seamlessly over MCP from top local kitchens.
          </p>

          <div className="hidden sm:flex flex-wrap items-center gap-5 pt-2 text-xs font-semibold text-white">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-accent" aria-hidden="true" />
              Personalized AI discovery
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-accent" aria-hidden="true" />
              Transparent INR pricing
            </span>
          </div>
        </motion.div>
      </section>

      {/* RIGHT SIDE: AUTHENTICATION FORMS */}
      <main className="lg:col-span-6 flex flex-col items-center justify-center p-4 sm:p-8 lg:p-12 bg-background">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.42, ease: EASE_OUT }}
          className="w-full max-w-md flex flex-col gap-4"
        >
          {/* Mode Switcher */}
          <div
            role="group"
            aria-label="Authentication mode"
            className="flex items-center gap-1 p-1 rounded-full bg-white border border-border shadow-sm"
          >
            {(["login", "signup"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => switchMode(tab)}
                className={`relative flex-1 py-2 rounded-full text-xs font-semibold transition-colors z-10 ${
                  mode === tab ? "text-white" : "text-primary-text hover:bg-surface-subtle"
                }`}
              >
                {mode === tab && (
                  <motion.span
                    layoutId="auth-mode-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full bg-primary shadow-sm -z-10"
                  />
                )}
                {tab === "login" ? "Login" : "Sign Up"}
              </button>
            ))}
          </div>

          {/* Auth Card */}
          <div className="bg-white border border-border rounded-2xl p-6 sm:p-8 shadow-lg shadow-primary/5 flex flex-col gap-5">
            <AnimatePresence>
              {success && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="status"
                  className="rounded-xl p-3 bg-success-container text-on-success-container border border-success/40 flex items-center gap-2 text-xs font-semibold"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{success}</span>
                </motion.div>
              )}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  role="alert"
                  className="rounded-xl p-3 bg-error-container text-on-error-container border border-error/40 flex items-start gap-2 text-xs font-semibold"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {mode === "login" ? (
                <motion.form
                  key="login-form"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  onSubmit={handleSubmit}
                  noValidate
                  className="flex flex-col gap-4"
                >
                  <div>
                    <h2 className="font-display font-bold text-2xl text-primary-text">Welcome back</h2>
                    <p className="text-sm text-text-muted mt-0.5">
                      Sign in to continue ordering with Twiggy Genie.
                    </p>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-primary-text">Email</span>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.in"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="h-11 px-4 rounded-xl bg-background border border-border text-sm text-primary-text placeholder:text-text-muted focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition"
                    />
                    {fieldErrors.email && (
                      <span className="text-xs text-on-error-container">{fieldErrors.email}</span>
                    )}
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-primary-text">Password</span>
                    <div className="relative flex items-center">
                      <input
                        type={showPw ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Enter your password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="w-full h-11 pl-4 pr-11 rounded-xl bg-background border border-border text-sm text-primary-text placeholder:text-text-muted focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((s) => !s)}
                        aria-label={showPw ? "Hide password" : "Show password"}
                        className="absolute right-3 text-text-muted hover:text-primary-text transition"
                      >
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <span className="text-xs text-on-error-container">{fieldErrors.password}</span>
                    )}
                  </label>

                  <div className="flex items-center justify-between text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="rounded border-border-strong text-primary focus:ring-primary"
                      />
                      <span className="text-primary-text">Remember me</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => quickDemo("customer")}
                      className="font-semibold text-primary hover:text-primary-hover transition"
                    >
                      Try instant demo
                    </button>
                  </div>

                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    transition={SPRING_SNAPPY}
                    type="submit"
                    disabled={loading}
                    className="btn-shine h-11 w-full rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm shadow-primary/20 transition"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    {loading ? "Signing in..." : "Log in"}
                  </motion.button>

                  <p className="text-xs text-text-muted text-center">
                    New to Twiggy Genie?{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("signup")}
                      className="font-semibold text-primary hover:text-primary-hover"
                    >
                      Create account
                    </button>
                  </p>
                </motion.form>
              ) : (
                <motion.form
                  key="signup-form"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.22, ease: EASE_OUT }}
                  onSubmit={handleSubmit}
                  noValidate
                  className="flex flex-col gap-3.5"
                >
                  <div>
                    <h2 className="font-display font-bold text-2xl text-primary-text">Create your account</h2>
                    <p className="text-sm text-text-muted mt-0.5">
                      Set up your personalized AI dining profile.
                    </p>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-primary-text">Full name</span>
                    <input
                      type="text"
                      placeholder="Andrew Thomas"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="h-10 px-4 rounded-xl bg-background border border-border text-sm focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition"
                    />
                    {fieldErrors.name && (
                      <span className="text-xs text-on-error-container">{fieldErrors.name}</span>
                    )}
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-primary-text">Email</span>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.in"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="h-10 px-4 rounded-xl bg-background border border-border text-sm focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition"
                    />
                    {fieldErrors.email && (
                      <span className="text-xs text-on-error-container">{fieldErrors.email}</span>
                    )}
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-primary-text">Password</span>
                      <input
                        type={showPw ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Min 6 characters"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="h-10 px-3.5 rounded-xl bg-background border border-border text-sm focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition"
                      />
                      {fieldErrors.password && (
                        <span className="text-xs text-on-error-container">{fieldErrors.password}</span>
                      )}
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-primary-text">Confirm password</span>
                      <div className="relative flex items-center">
                        <input
                          type={showConfirmPw ? "text" : "password"}
                          autoComplete="new-password"
                          placeholder="Re-enter password"
                          value={form.confirmPassword}
                          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                          className="w-full h-10 pl-3.5 pr-9 rounded-xl bg-background border border-border text-sm focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPw((s) => !s)}
                          aria-label={showConfirmPw ? "Hide confirm password" : "Show confirm password"}
                          className="absolute right-2.5 text-text-muted hover:text-primary-text"
                        >
                          {showConfirmPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      {fieldErrors.confirmPassword && (
                        <span className="text-xs text-on-error-container">{fieldErrors.confirmPassword}</span>
                      )}
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-primary-text">City</span>
                      <select
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        className="h-10 px-3 rounded-xl bg-background border border-border text-sm"
                      >
                        {["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-primary-text">Diet</span>
                      <select
                        value={form.diet}
                        onChange={(e) => setForm({ ...form, diet: e.target.value })}
                        className="h-10 px-3 rounded-xl bg-background border border-border text-sm"
                      >
                        <option value="veg">Veg</option>
                        <option value="jain">Jain</option>
                        <option value="eggetarian">Eggetarian</option>
                        <option value="nonveg">Non-Veg</option>
                      </select>
                    </label>
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-semibold text-primary-text">Allergens (optional)</span>
                    <input
                      type="text"
                      placeholder="peanut, dairy, shellfish"
                      value={form.allergens}
                      onChange={(e) => setForm({ ...form, allergens: e.target.value })}
                      className="h-10 px-4 rounded-xl bg-background border border-border text-sm focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition"
                    />
                  </label>

                  <motion.button
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.98 }}
                    transition={SPRING_SNAPPY}
                    type="submit"
                    disabled={loading}
                    className="btn-shine h-11 w-full rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm shadow-primary/20 transition"
                  >
                    {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    {loading ? "Creating account..." : "Create account"}
                  </motion.button>

                  <p className="text-xs text-text-muted text-center">
                    Already have an account?{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="font-semibold text-primary hover:text-primary-hover"
                    >
                      Log in
                    </button>
                  </p>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Quick Customer Demo Strip */}
            <div className="pt-4 border-t border-border space-y-2">
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={SPRING_SNAPPY}
                type="button"
                disabled={loading}
                onClick={() => quickDemo("customer")}
                className="w-full py-2.5 px-4 rounded-xl bg-primary-container hover:bg-secondary-container text-primary text-xs font-semibold transition"
              >
                Instant Customer Demo (Veg, No Peanuts)
              </motion.button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => quickDemo("admin")}
                  className="py-1.5 px-3 rounded-xl bg-background border border-border hover:border-primary/40 text-secondary-text hover:text-primary-text text-[11px] font-semibold transition"
                >
                  Admin Demo
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => quickDemo("developer")}
                  className="py-1.5 px-3 rounded-xl bg-accent-container hover:bg-accent/25 text-accent-text text-[11px] font-semibold transition"
                >
                  Developer Demo
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
