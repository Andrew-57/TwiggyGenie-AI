"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Save,
  CheckCircle2,
  BadgeCheck,
  Pencil,
  UtensilsCrossed,
  ShieldAlert,
  AlertTriangle,
  Wallet,
  BellRing,
  Lock,
  Laptop,
  LogOut,
} from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch, clearToken } from "@/lib/api";
import { EASE_OUT, SPRING_SNAPPY } from "@/components/MotionPrimitives";

const ALL_CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];

const DIET_OPTIONS = [
  { value: "veg", label: "Vegetarian" },
  { value: "jain", label: "Jain" },
  { value: "eggetarian", label: "Eggetarian" },
  { value: "nonveg", label: "Non-vegetarian" },
];

const CUISINE_OPTIONS = ["South Indian", "Coastal", "North Indian", "Chinese", "Millet Bowls"];
const SPICE_OPTIONS = ["Mild", "Medium", "Spicy"];
const ALLERGEN_OPTIONS = [
  { value: "dairy", label: "Dairy" },
  { value: "gluten", label: "Gluten" },
  { value: "soy", label: "Soy" },
  { value: "peanut", label: "Peanut" },
  { value: "tree_nuts", label: "Tree nuts" },
  { value: "egg", label: "Egg" },
  { value: "shellfish", label: "Shellfish" },
];
const BUDGET_PRESETS = [300, 500, 600, 1000];

export default function ProfilePage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    city: "Chennai",
    address: "",
    diet: "veg",
    allergens: [] as string[],
    default_budget: 500,
  });
  const [editing, setEditing] = useState(false);
  const [cuisines, setCuisines] = useState<string[]>(["South Indian", "Chinese"]);
  const [spice, setSpice] = useState("Medium");
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [accountAlerts, setAccountAlerts] = useState(true);
  const [showPasswordPanel, setShowPasswordPanel] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<any>("/api/auth/profile")
      .then((u) =>
        setForm({
          name: u.name || "",
          email: u.email || "",
          city: u.city || "Chennai",
          address: u.address || "",
          diet: u.diet || "veg",
          allergens: Array.isArray(u.allergens)
            ? u.allergens.map((a: string) => a.toLowerCase().trim())
            : [],
          default_budget: u.default_budget || 500,
        })
      )
      .catch(() => {});
  }, []);

  const toggleAllergen = (val: string) => {
    setForm((prev) => {
      const exists = prev.allergens.includes(val);
      return {
        ...prev,
        allergens: exists
          ? prev.allergens.filter((a) => a !== val)
          : [...prev.allergens, val],
      };
    });
  };

  const toggleCuisine = (c: string) => {
    setCuisines((prev) =>
      prev.includes(c) ? prev.filter((item) => item !== c) : [...prev, c]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      await apiFetch("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name,
          city: form.city,
          address: form.address,
          diet: form.diet,
          allergens: form.allergens,
          default_budget: Number(form.default_budget) || 500,
        }),
      });
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 3500);
    } catch (err: any) {
      setError(err.message || "Could not save preferences.");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPwMessage(null);
    if (!currentPassword || newPassword.length < 6) {
      setPwMessage({ type: "err", text: "Enter your current password and a new password (min 6 characters)." });
      return;
    }
    setPwSaving(true);
    try {
      await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      setCurrentPassword("");
      setNewPassword("");
      setPwMessage({ type: "ok", text: "Password updated successfully." });
    } catch (err: any) {
      setPwMessage({ type: "err", text: err.message || "Could not update password." });
    } finally {
      setPwSaving(false);
    }
  };

  const handleLogout = () => {
    clearToken();
    router.push("/login");
  };

  const initials = (form.name || "TG")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");

  return (
    <DashboardShell
      title="My Profile & Preferences"
      subtitle="Manage your personal details, dietary rules, allergen safeguards, and security"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
        className="max-w-[1220px] mx-auto space-y-6 pb-12"
      >
        {/* PAGE HEADER */}
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display font-bold text-2xl lg:text-3xl text-primary-text">
              My Profile &amp; Preferences
            </h1>
            <p className="text-sm lg:text-base text-text-muted mt-0.5">
              Manage your personal details, dietary rules, allergen safeguards, and security.
            </p>
          </div>
          <motion.button
            whileHover={{ y: -1, scale: 1.02 }}
            whileTap={{ scale: 0.96 }}
            transition={SPRING_SNAPPY}
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 text-sm font-semibold shadow-sm transition"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Preferences"}
          </motion.button>
        </section>

        {/* TOAST / ERROR */}
        <AnimatePresence>
          {saved && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="status"
              className="rounded-xl p-4 bg-success-container text-on-success-container border border-success/40 flex items-center gap-2.5 text-sm font-semibold"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              Your profile, allergen safeguards, and budget preferences have been updated.
            </motion.div>
          )}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              role="alert"
              className="rounded-xl p-4 bg-error-container text-on-error-container border border-error/40 text-sm font-semibold"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* SETTINGS GRID */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (7 cols) */}
          <div className="xl:col-span-7 flex flex-col gap-6">
            {/* 1. PERSONAL INFORMATION */}
            <section
              aria-labelledby="personal-info-heading"
              className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-primary" />
                  <h2 id="personal-info-heading" className="font-display font-bold text-lg text-primary-text">
                    Personal Information
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-subtle text-on-primary-container hover:bg-primary-container text-xs font-semibold transition"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  {editing ? "Done editing" : "Edit profile"}
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-secondary text-on-primary font-display font-bold text-2xl flex items-center justify-center border-2 border-primary-container shadow-sm shrink-0">
                  {initials}
                </div>
                <div className="space-y-0.5">
                  <p className="font-display font-semibold text-base text-primary-text">
                    {form.name || "Twiggy Customer"}
                  </p>
                  <p className="text-xs text-text-muted">
                    {form.city}, India • Verified account
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-primary-text">Full name</span>
                  <input
                    type="text"
                    value={form.name}
                    readOnly={!editing}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={`h-10 px-3.5 rounded-xl border border-border text-sm text-primary-text focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition ${
                      editing ? "bg-surface" : "bg-background"
                    }`}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-primary-text">Email</span>
                  <input
                    type="email"
                    value={form.email}
                    readOnly={!editing}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={`h-10 px-3.5 rounded-xl border border-border text-sm text-primary-text focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition ${
                      editing ? "bg-surface" : "bg-background"
                    }`}
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-primary-text">City</span>
                  <select
                    value={form.city}
                    disabled={!editing}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className={`h-10 px-3.5 rounded-xl border border-border text-sm text-primary-text focus:border-primary focus:outline-none transition ${
                      editing ? "bg-surface" : "bg-background opacity-90"
                    }`}
                  >
                    {ALL_CITIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-primary-text">Delivery address</span>
                  <input
                    type="text"
                    value={form.address}
                    readOnly={!editing}
                    placeholder="Street, area, landmark"
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className={`h-10 px-3.5 rounded-xl border border-border text-sm text-primary-text focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none transition ${
                      editing ? "bg-surface" : "bg-background"
                    }`}
                  />
                </label>
              </div>
              <div className="pt-3 border-t border-border flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 text-xs font-semibold transition shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Save Personal Info"}
                </button>
              </div>
            </section>

            {/* 2. FOOD PREFERENCES */}
            <section
              aria-labelledby="food-prefs-heading"
              className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-5"
            >
              <div className="flex items-center gap-2 pb-3 border-b border-border">
                <UtensilsCrossed className="w-5 h-5 text-primary" />
                <h2 id="food-prefs-heading" className="font-display font-bold text-lg text-primary-text">
                  Food Preferences
                </h2>
              </div>

              {/* Dietary Mode */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-primary-text">Dietary Preference</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="Dietary preference">
                  {DIET_OPTIONS.map((opt) => {
                    const active = form.diet === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setForm({ ...form, diet: opt.value })}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-center transition ${
                          active
                            ? "border-primary bg-primary-container text-on-primary-container shadow-sm"
                            : "border-border bg-background text-primary-text hover:bg-surface-subtle"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Preferred Cuisines */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-primary-text">Preferred Cuisines</span>
                <div className="flex flex-wrap gap-2">
                  {CUISINE_OPTIONS.map((c) => {
                    const active = cuisines.includes(c);
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleCuisine(c)}
                        className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold transition ${
                          active
                            ? "border-primary bg-primary-container text-on-primary-container"
                            : "border-border bg-background text-primary-text hover:bg-surface-subtle"
                        }`}
                      >
                        {c}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Spice Level */}
              <div className="space-y-2">
                <span className="text-xs font-semibold text-primary-text">Preferred Spice Level</span>
                <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Preferred spice level">
                  {SPICE_OPTIONS.map((s) => {
                    const active = spice === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSpice(s)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-semibold text-center transition ${
                          active
                            ? "border-accent bg-accent-container text-on-accent-container"
                            : "border-border bg-background text-primary-text hover:bg-surface-subtle"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="pt-3 border-t border-border flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 text-xs font-semibold transition shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Save Food Preferences"}
                </button>
              </div>
            </section>

            {/* 3. ALLERGEN SETTINGS */}
            <section
              aria-labelledby="allergen-heading"
              className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2 pb-3 border-b border-border">
                <ShieldAlert className="w-5 h-5 text-primary" />
                <h2 id="allergen-heading" className="font-display font-bold text-lg text-primary-text">
                  Allergen Settings
                </h2>
              </div>

              <div
                role="note"
                className="p-3.5 rounded-xl bg-warning-container text-on-warning-container border border-warning/50 flex items-start gap-2.5 text-xs sm:text-sm"
              >
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>
                  <strong>Active Safety Enforcement:</strong> Allergen preferences are enforced during AI Genie recommendations, menu filtering, and cart checkout validation.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5" role="group" aria-label="Allergens to exclude">
                {ALLERGEN_OPTIONS.map((a) => {
                  const checked = form.allergens.includes(a.value);
                  return (
                    <label
                      key={a.value}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                        checked
                          ? "border-primary bg-primary-container text-on-primary-container"
                          : "border-border bg-background text-primary-text hover:border-primary/40"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAllergen(a.value)}
                        className="rounded border-border-strong text-primary focus:ring-primary"
                      />
                      <span>{a.label}</span>
                    </label>
                  );
                })}
              </div>
              <div className="pt-3 border-t border-border flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 text-xs font-semibold transition shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Save Allergens"}
                </button>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN (5 cols) */}
          <div className="xl:col-span-5 flex flex-col gap-6">
            {/* 4. BUDGET SETTINGS */}
            <section
              aria-labelledby="budget-heading"
              className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border">
                <div className="flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-primary" />
                  <h2 id="budget-heading" className="font-display font-bold text-lg text-primary-text">
                    Budget Settings
                  </h2>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-subtle text-primary-text text-[11px] font-mono font-semibold">
                  Currency: INR
                </span>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs font-semibold text-primary-text">Default meal budget (₹)</span>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-sm text-text-muted font-mono">₹</span>
                  <input
                    type="number"
                    min={100}
                    step={50}
                    value={form.default_budget}
                    onChange={(e) => setForm({ ...form, default_budget: Number(e.target.value) })}
                    className="w-full h-10 pl-8 pr-3.5 rounded-xl bg-background border border-border text-sm text-primary-text tabular-nums focus:bg-surface focus:border-primary focus:ring-2 focus:ring-primary-container focus:outline-none"
                  />
                </div>
              </label>

              <div className="flex flex-wrap gap-2">
                {BUDGET_PRESETS.map((amount) => {
                  const active = Number(form.default_budget) === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => setForm({ ...form, default_budget: amount })}
                      className={`px-3.5 py-1.5 rounded-full border text-xs font-semibold tabular-nums transition ${
                        active
                          ? "border-primary bg-primary-container text-on-primary-container"
                          : "border-border bg-background text-primary-text hover:bg-surface-subtle"
                      }`}
                    >
                      ₹{amount.toLocaleString("en-IN")}
                    </button>
                  );
                })}
              </div>
              <div className="pt-3 border-t border-border flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 text-xs font-semibold transition shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Save Budget"}
                </button>
              </div>
            </section>

            {/* 5. NOTIFICATIONS */}
            <section
              aria-labelledby="notifications-heading"
              className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2 pb-3 border-b border-border">
                <BellRing className="w-5 h-5 text-primary" />
                <h2 id="notifications-heading" className="font-display font-bold text-lg text-primary-text">
                  Notifications
                </h2>
              </div>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-background border border-border cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-primary-text">Order updates</p>
                  <p className="text-xs text-text-muted">Kitchen acceptance, prep, and ready alerts</p>
                </div>
                <input
                  type="checkbox"
                  checked={orderAlerts}
                  onChange={(e) => setOrderAlerts(e.target.checked)}
                  className="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-background border border-border cursor-pointer">
                <div>
                  <p className="text-sm font-semibold text-primary-text">Account notifications</p>
                  <p className="text-xs text-text-muted">Sign-in alerts and preference confirmations</p>
                </div>
                <input
                  type="checkbox"
                  checked={accountAlerts}
                  onChange={(e) => setAccountAlerts(e.target.checked)}
                  className="w-5 h-5 rounded border-border-strong text-primary focus:ring-primary"
                />
              </label>
              <div className="pt-3 border-t border-border flex justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 text-xs font-semibold transition shadow-sm"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? "Saving..." : "Save Notifications"}
                </button>
              </div>
            </section>

            {/* 6. ACCOUNT SECURITY */}
            <section
              aria-labelledby="security-heading"
              className="bg-surface border border-border rounded-2xl p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2 pb-3 border-b border-border">
                <Lock className="w-5 h-5 text-primary" />
                <h2 id="security-heading" className="font-display font-bold text-lg text-primary-text">
                  Account Security
                </h2>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-primary-text">Password</p>
                  <p className="text-xs text-text-muted">Protected with bcrypt hashing</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPasswordPanel((v) => !v)}
                  className="shrink-0 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-semibold text-primary-text hover:bg-surface-subtle transition"
                >
                  Change password
                </button>
              </div>

              <AnimatePresence>
                {showPasswordPanel && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-3.5 rounded-xl bg-background border border-border space-y-2.5">
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Current password"
                        aria-label="Current password"
                        className="w-full h-9 px-3 rounded-lg bg-surface border border-border text-xs text-primary-text"
                      />
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="New password (min 6 chars)"
                        aria-label="New password"
                        className="w-full h-9 px-3 rounded-lg bg-surface border border-border text-xs text-primary-text"
                      />
                      {pwMessage && (
                        <p
                          role="status"
                          className={`text-[11px] font-semibold ${
                            pwMessage.type === "ok" ? "text-success" : "text-error"
                          }`}
                        >
                          {pwMessage.text}
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={pwSaving}
                        onClick={handleChangePassword}
                        className="px-3 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-60 text-xs font-semibold"
                      >
                        {pwSaving ? "Updating..." : "Update password"}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="pt-3 border-t border-border space-y-2">
                <span className="text-xs font-semibold text-primary-text">Active sessions</span>
                <div className="p-3 rounded-xl bg-background border border-border flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Laptop className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-xs font-semibold text-primary-text">Current Browser</p>
                      <p className="text-[11px] text-text-muted">{form.city}, India • Active session</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-success-container text-on-success-container text-[11px] font-semibold">
                    Active
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-error-container text-on-error-container hover:opacity-90 text-sm font-semibold transition"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
                </button>
              </div>
            </section>
          </div>
        </div>
      </motion.div>
    </DashboardShell>
  );
}
