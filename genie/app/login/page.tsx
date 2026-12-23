"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { apiFetch, setToken } from "@/lib/api";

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
    <main className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md bg-white border border-border rounded-2xl p-8 shadow-sm">
        <div className="flex items-center gap-2.5 mb-6">
          <div className="p-2.5 bg-primary rounded-xl text-white">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-bold text-2xl text-primary-text">Twiggy Genie</h1>
            <p className="text-xs text-secondary-text">AI Food Ordering over MCP</p>
          </div>
        </div>

        <div className="space-y-2 mb-6">
          <button
            disabled={loading}
            onClick={() => quickDemo("customer")}
            className="w-full py-2.5 px-4 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl text-sm transition"
          >
            Instant Customer Demo (Veg, No Peanuts)
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              disabled={loading}
              onClick={() => quickDemo("admin")}
              className="py-2 px-3 bg-primary-container hover:bg-primary-container/80 text-primary font-semibold rounded-xl text-xs transition"
            >
              Admin Demo
            </button>
            <button
              disabled={loading}
              onClick={() => quickDemo("developer")}
              className="py-2 px-3 bg-accent/20 hover:bg-accent/30 text-primary-text font-semibold rounded-xl text-xs transition"
            >
              Developer Demo
            </button>
          </div>
        </div>

        <div className="flex gap-2 mb-4 bg-background p-1 rounded-xl border border-border">
          <button
            onClick={() => setMode("login")}
            className={`flex-1 py-1.5 rounded-lg text-sm font-semibold transition ${
              mode === "login" ? "bg-white text-primary-text shadow-sm" : "text-secondary-text"
            }`}
          >
            Login
          </button>
          <button
            onClick={() => setMode("signup")}
            className={`flex-1 py-1.5 rounded-lg text-sm font-semibold transition ${
              mode === "signup" ? "bg-white text-primary-text shadow-sm" : "text-secondary-text"
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {mode === "signup" && (
            <input
              type="text"
              placeholder="Full Name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm"
            />
          )}
          <input
            type="email"
            aria-label="Email address"
            autoComplete="email"
            placeholder="Email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm"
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
            className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm"
          />
          {mode === "signup" && (
            <>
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
            </>
          )}
          {error && <p className="text-xs text-error font-medium">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-primary-text hover:bg-primary-text/90 text-white rounded-xl text-sm font-semibold"
          >
            {mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
      </div>
    </main>
  );
}
