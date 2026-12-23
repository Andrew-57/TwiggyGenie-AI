"use client";

import React, { useEffect, useState } from "react";
import { DashboardShell } from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";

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
  };

  return (
    <DashboardShell title="Profile & Dietary Preferences" subtitle="Enforced automatically on every search and order">
      <form onSubmit={handleSave} className="max-w-xl bg-white border border-border rounded-2xl p-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-secondary-text mb-1">Name</label>
          <input
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-secondary-text mb-1">City</label>
            <select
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
            <label className="block text-xs font-semibold text-secondary-text mb-1">Diet</label>
            <select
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
          <label className="block text-xs font-semibold text-secondary-text mb-1">Allergens (comma-separated)</label>
          <input
            type="text"
            value={form.allergens}
            onChange={(e) => setForm({ ...form, allergens: e.target.value })}
            placeholder="peanut, shellfish, dairy"
            className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-secondary-text mb-1">Default Budget (₹)</label>
          <input
            type="number"
            value={form.default_budget}
            onChange={(e) => setForm({ ...form, default_budget: Number(e.target.value) })}
            className="w-full px-3.5 py-2 bg-background border border-border rounded-xl text-sm"
          />
        </div>
        {saved && <p className="text-xs font-semibold text-primary">Preferences saved!</p>}
        <button type="submit" className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white font-semibold rounded-xl text-sm">
          Save Preferences
        </button>
      </form>
    </DashboardShell>
  );
}
