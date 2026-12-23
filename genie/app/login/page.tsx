"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { apiFetch, setToken } from "@/lib/api";
import { EASE_OUT, SPRING_SNAPPY } from "@/components/MotionPrimitives";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [form, setForm] = useState({
    email: "",
    password: "",
    name: "",
    city: "Bengaluru",
    diet: "veg",
    allergens: "",
    default_budget: 500,
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const quickDemo = async (role: "customer" | "admin" | "developer") => {
    setLoading(true);
    setError("");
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
      router.push(role === "admin" ? "/admin" : role === "developer" ? "/developer" : "/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const path = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login"
          ? { email: form.email, password: form.password }
          : {
              ...form,
              allergens: form.allergens
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            };
      const data = await apiFetch<{ token: string; user: { role: string } }>(path, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setToken(data.token);
      router.push(data.user.role === "admin" ? "/admin" : data.user.role === "developer" ? "/developer" : "/");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center bg-background p-4 overflow-hidden">
      {/* Ambient floating aurora orbs (GPU transform only) */}
      <div
        aria-hidden="true"
        className="aurora-blob pointer-events-none fixed -top-32 -left-28 w-[420px] h-[420px] rounded-full bg-primary/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="aurora-blob-alt pointer-events-none fixed -bottom-36 -right-24 w-[440px] h-[440px] rounded-full bg-accent/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="aurora-blob pointer-events-none fixed top-1/3 right-1/4 w-[280px] h-[280px] rounded-full bg-secondary/10 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: EASE_OUT }}
        className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md border border-border rounded-2xl p-8 shadow-xl shadow-primary/5"
      >
        <div className="flex items-center gap-3 mb-6">
          <motion.div
            initial={{ rotate: -14, scale: 0.8 }}
            animate={{ rotate: 0, scale: 1 }}
            transition={SPRING_SNAPPY}
            whileHover={{ rotate: 12, scale: 1.08 }}
            className="float-gentle p-2.5 bg-gradient-to-br from-primary to-secondary rounded-xl text-white shadow-md shadow-primary/25"
          >
            <Sparkles className="w-5 h-5" />
          </motion.div>
          <div>
            <h1 className="font-display font-bold text-2xl text-primary-text">Twiggy Genie</h1>
            <p className="text-xs text-secondary-text">AI Food Ordering over MCP</p>
          </div>
        </div>

        <div className="space-y-2 mb-6">
          <motion.button
            whileHover={{ y: -1, scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={SPRING_SNAPPY}
            disabled={loading}
            onClick={() => quickDemo("customer")}
            className="btn-shine w-full py-2.5 px-4 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl text-sm shadow-sm shadow-primary/20 transition"
          >
            Instant Customer Demo (Veg, No Peanuts)
          </motion.button>
          <div className="grid grid-cols-2 gap-2">
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              disabled={loading}
              onClick={() => quickDemo("admin")}
              className="py-2 px-3 bg-primary-container hover:bg-secondary-container text-primary font-semibold rounded-xl text-xs transition"
            >
              Admin Demo
            </motion.button>
            <motion.button
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.97 }}
              disabled={loading}
              onClick={() => quickDemo("developer")}
              className="py-2 px-3 bg-accent/20 hover:bg-accent/30 text-primary-text font-semibold rounded-xl text-xs transition"
            >
              Developer Demo
            </motion.button>
          </div>
        </div>

        <div className="relative flex gap-1 mb-4 bg-background p-1 rounded-xl border border-border">
          {(["login", "signup"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMode(tab)}
              className={`relative flex-1 py-1.5 rounded-lg text-sm font-semibold transition-colors z-10 ${
                mode === tab ? "text-primary-text" : "text-secondary-text hover:text-primary-text"
              }`}
            >
              {mode === tab && (
                <motion.span
                  layoutId="auth-tab-pill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 bg-white rounded-lg shadow-sm border border-border/60 -z-10"
                />
              )}
              {tab === "login" ? "Login" : "Sign Up"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <AnimatePresence initial={false}>
            {mode === "signup" && (
              <motion.div
                key="signup-name"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.24, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <input
                  type="text"
                  placeholder="Full Name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm focus:border-primary transition"
                />
              </motion.div>
            )}
          </AnimatePresence>
          <input
            type="email"
            aria-label="Email address"
            autoComplete="email"
            placeholder="Email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm focus:border-primary transition"
          />
          <input
            type="password"
            aria-label="Password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            placeholder={mode === "signup" ? "Password (min 6 characters)" : "Password"}
            minLength={mode === "signup" ? 6 : 1}
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm focus:border-primary transition"
          />
          <AnimatePresence initial={false}>
            {mode === "signup" && (
              <motion.div
                key="signup-extra"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.26, ease: EASE_OUT }}
                className="space-y-3 overflow-hidden"
              >
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="City"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="px-3 py-2.5 bg-background border border-border rounded-xl text-sm"
                  >
                    {["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Dietary preference"
                    value={form.diet}
                    onChange={(e) => setForm({ ...form, diet: e.target.value })}
                    className="px-3 py-2.5 bg-background border border-border rounded-xl text-sm"
                  >
                    <option value="veg">Veg</option>
                    <option value="jain">Jain</option>
                    <option value="eggetarian">Eggetarian</option>
                    <option value="nonveg">Non-Veg</option>
                  </select>
                </div>
                <input
                  type="text"
                  aria-label="Allergens"
                  placeholder="Allergens (comma-separated, optional)"
                  value={form.allergens}
                  onChange={(e) => setForm({ ...form, allergens: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm"
                />
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {error && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                role="alert"
                className="text-xs text-error font-medium"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
          <motion.button
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={SPRING_SNAPPY}
            type="submit"
            disabled={loading}
            className="btn-shine w-full py-2.5 bg-primary-text hover:bg-primary-text/90 text-white rounded-xl text-sm font-semibold transition"
          >
            {mode === "login" ? "Sign In" : "Create Account"}
          </motion.button>
        </form>
      </motion.div>
    </main>
  );
}
