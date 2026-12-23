"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  Home,
  Compass,
  ShoppingCart,
  Package,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { apiFetch, clearToken, getToken } from "@/lib/api";
import { EASE_OUT, PageTransition, SPRING_SNAPPY } from "@/components/MotionPrimitives";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
  city: string;
  address: string;
  diet: "veg" | "jain" | "eggetarian" | "nonveg";
  allergens: string[];
  default_budget: number;
}

export function DashboardShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push("/login");
      return;
    }
    apiFetch<UserProfile>("/api/auth/profile")
      .then(setUser)
      .catch(() => router.push("/login"));
  }, [router]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const handleLogout = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on stateless logout
    }
    clearToken();
    router.push("/login");
  };

  const navItems = [
    { href: "/", label: "Home", icon: Home, roles: ["customer", "admin"] },
    { href: "/genie", label: "Genie AI Chat", icon: Sparkles, roles: ["customer", "admin"] },
    { href: "/restaurants", label: "Restaurants", icon: Compass, roles: ["customer", "admin"] },
    { href: "/cart", label: "My Cart", icon: ShoppingCart, roles: ["customer", "admin"] },
    { href: "/orders", label: "My Orders", icon: Package, roles: ["customer", "admin"] },
    { href: "/profile", label: "Profile & Diet", icon: User, roles: ["customer", "admin"] },
    { href: "/admin", label: "Admin Console", icon: ShieldCheck, roles: ["admin"] },
  ].filter((item) => (user ? item.roles.includes(user.role) : item.roles.includes("customer")));

  return (
    <div className="min-h-screen flex bg-background text-primary-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[260px] bg-white border-r border-border flex-col justify-between p-5 shrink-0">
        <div>
          <Link href="/" className="group flex items-center gap-2.5 px-2 mb-8">
            <motion.div
              whileHover={{ rotate: 12, scale: 1.08 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              className="p-2 bg-gradient-to-br from-primary to-secondary rounded-xl text-white shadow-sm"
            >
              <Sparkles className="w-5 h-5" />
            </motion.div>
            <span className="font-display font-bold text-xl text-primary-text group-hover:text-primary transition-colors">
              Twiggy Genie
            </span>
          </Link>

          <nav aria-label="Main navigation" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    active ? "text-primary" : "text-secondary-text hover:text-primary-text"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-xl bg-primary-container border border-primary/10"
                    />
                  )}
                  <motion.span
                    whileHover={{ x: 2 }}
                    transition={SPRING_SNAPPY}
                    className="relative z-10 flex items-center gap-3 w-full"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </motion.span>
                </Link>
              );
            })}
          </nav>
        </div>

        {user && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
            className="border-t border-border pt-4 space-y-3"
          >
            <div className="px-2">
              <div className="text-sm font-semibold text-primary-text truncate">{user.name}</div>
              <div className="text-xs text-secondary-text">
                {user.city} • {user.role.toUpperCase()}
              </div>
              <div className="mt-1 inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full bg-primary-container text-primary uppercase">
                {user.diet}
              </div>
            </div>
            <motion.button
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-secondary-text hover:text-error hover:bg-background rounded-xl transition"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </motion.button>
          </motion.div>
        )}
      </aside>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <motion.div
              initial={{ x: -280, opacity: 0.8 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0.8 }}
              transition={SPRING_SNAPPY}
              className="relative z-10 w-[260px] bg-white h-full p-5 flex flex-col justify-between border-r border-border shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="font-display font-bold text-lg text-primary-text">Twiggy Genie</span>
                  <button
                    aria-label="Close menu"
                    onClick={() => setMobileOpen(false)}
                    className="p-1.5 rounded-lg hover:bg-background transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <nav aria-label="Mobile navigation" className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                          active ? "bg-primary-container text-primary" : "text-primary-text hover:bg-background"
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
              </div>
              {user && (
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-secondary-text hover:text-error rounded-xl transition"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              )}
            </motion.div>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex-1 bg-black/35 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-border px-4 lg:px-8 flex items-center justify-between shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              whileTap={{ scale: 0.92 }}
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-background shrink-0"
            >
              <Menu className="w-5 h-5" />
            </motion.button>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              className="min-w-0"
            >
              <h1 className="font-display font-bold text-lg text-primary-text truncate">{title}</h1>
              {subtitle && <p className="text-xs text-secondary-text truncate">{subtitle}</p>}
            </motion.div>
          </div>
          {user && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="flex items-center gap-2 text-xs shrink-0"
            >
              <span className="hidden sm:inline px-2.5 py-1 rounded-full bg-primary-container text-primary font-semibold">
                Budget: ₹{user.default_budget}
              </span>
              {user.allergens.length > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-accent/20 text-primary-text font-semibold max-w-[140px] truncate">
                  No {user.allergens.join(", ")}
                </span>
              )}
            </motion.div>
          )}
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 lg:p-8 overflow-y-auto overflow-x-hidden">
          <PageTransition key={pathname}>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
