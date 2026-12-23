"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { EASE_OUT, SPRING_SNAPPY } from "@/components/MotionPrimitives";

export default function ProfilePage() {
  const [form, setForm] = useState({
    name: "",
    city: "Bengaluru",
    address: "",
    diet: "veg",
    allergens: "",
    default_budget: 500,
  });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch<any>("/api/auth/profile")
      .then((u) =>
        setForm({
          name: u.name || "",
          city: u.city || "Bengaluru",
          address: u.address || "",
          diet: u.diet || "veg",
          allergens: (u.allergens || []).join(", "),
          default_budget: u.default_budget || 500,
        })
      )
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await apiFetch("/api/auth/profile", {
      method: "PATCH",
      body: JSON.stringify({
        ...form,
        allergens: form.allergens
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <DashboardShell title="Profile & Dietary Preferences" subtitle="Enforced automatically on every search and order">
      <motion.form
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: EASE_OUT }}
        onSubmit={handleSave}
        className="max-w-xl bg-white border border-border rounded-2xl p-6 space-y-4 shadow-sm shadow-primary/5"
      >
        <div>
          <label htmlFor="profile-name" className="block text-xs font-semibold text-secondary-text mb-1">
            Name
          </label>
          <input
            id="profile-name"
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm focus:border-primary transition"
          />
        </div>
        <div>
          <label htmlFor="profile-address" className="block text-xs font-semibold text-secondary-text mb-1">
            Delivery Address
          </label>
          <input
            id="profile-address"
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="Street, area, landmark"
            className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm focus:border-primary transition"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="profile-city" className="block text-xs font-semibold text-secondary-text mb-1">
              City
            </label>
            <select
              id="profile-city"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm"
            >
              {["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="profile-diet" className="block text-xs font-semibold text-secondary-text mb-1">
              Diet
            </label>
            <select
              id="profile-diet"
              value={form.diet}
              onChange={(e) => setForm({ ...form, diet: e.target.value })}
              className="w-full px-3 py-2 bg-background border border-border rounded-xl text-sm"
            >
              <option value="veg">Veg</option>
              <option value="jain">Jain</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="nonveg">Non-Veg</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="profile-allergens" className="block text-xs font-semibold text-secondary-text mb-1">
            Allergens (comma-separated)
          </label>
          <input
            id="profile-allergens"
            type="text"
            value={form.allergens}
            onChange={(e) => setForm({ ...form, allergens: e.target.value })}
            placeholder="peanut, shellfish, dairy"
            className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm focus:border-primary transition"
          />
        </div>
        <div>
          <label htmlFor="profile-budget" className="block text-xs font-semibold text-secondary-text mb-1">
            Default Budget (₹)
          </label>
          <input
            id="profile-budget"
            type="number"
            min={1}
            value={form.default_budget}
            onChange={(e) => setForm({ ...form, default_budget: Number(e.target.value) })}
            className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm focus:border-primary transition"
          />
        </div>
        <AnimatePresence>
          {saved && (
            <motion.p
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={SPRING_SNAPPY}
              className="flex items-center gap-1.5 text-xs font-semibold text-success bg-success-container border border-success/20 px-3 py-2 rounded-xl w-fit"
            >
              <CheckCircle2 className="w-4 h-4" /> Preferences saved!
            </motion.p>
          )}
        </AnimatePresence>
        <motion.button
          whileHover={{ y: -1, scale: 1.02 }}
          whileTap={{ scale: 0.96 }}
          transition={SPRING_SNAPPY}
          type="submit"
          className="btn-shine px-5 py-2.5 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl text-sm shadow-sm shadow-primary/20 transition"
        >
          Save Preferences
        </motion.button>
      </motion.form>
    </DashboardShell>
  );
}
