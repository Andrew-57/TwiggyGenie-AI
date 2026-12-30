"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  Home,
  Compass,
  ShoppingBag,
  Package,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  HelpCircle,
  Bell,
  Search,
  MapPin,
  Sun,
  Moon,
} from "lucide-react";
import { apiFetch, clearToken, getToken, isCacheFresh, readCache, subscribeDataUpdate } from "@/lib/api";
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
  const [cartCount, setCartCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [topSearch, setTopSearch] = useState("");
  const [dark, setDark] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("tg_theme") === "dark";
    setDark(saved);
    document.documentElement.classList.toggle("dark", saved);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("tg_theme", next ? "dark" : "light");
  };

  useEffect(() => {
    let active = true;
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }

    const applyCart = (c: { items?: { quantity: number }[] } | null) => {
      if (!active || !c) return;
      setCartCount((c.items || []).reduce((acc, i) => acc + (i.quantity || 0), 0));
    };

    // Hydrate synchronously from SWR cache so page transitions have zero header/badge flash
    const cachedUser = readCache<UserProfile>("/api/auth/profile");
    if (cachedUser && active) setUser(cachedUser);
    const cachedCart = readCache<{ items?: { quantity: number }[] }>("/api/cart");
    if (cachedCart) applyCart(cachedCart);

    if (!cachedUser || !isCacheFresh("/api/auth/profile", 60_000)) {
      apiFetch<UserProfile>("/api/auth/profile")
        .then((u) => {
          if (active) setUser(u);
        })
        .catch(() => {
          // Real 401 responses are already cleared & redirected inside apiFetch.
          // Do NOT log out on aborted fetches or transient errors caused by rapid reloads.
        });
    }
    if (!cachedCart || !isCacheFresh("/api/cart", 20_000)) {
      apiFetch<{ items?: { quantity: number }[] }>("/api/cart")
        .then(applyCart)
        .catch(() => {});
    }

    const unsub = subscribeDataUpdate((topic) => {
      if (!active) return;
      if (topic === "cart") {
        applyCart(readCache<{ items?: { quantity: number }[] }>("/api/cart"));
      } else if (topic === "profile") {
        const u = readCache<UserProfile>("/api/auth/profile");
        if (u) setUser(u);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [router, pathname]);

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

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = topSearch.trim();
    router.push(q ? `/restaurants?query=${encodeURIComponent(q)}` : "/restaurants");
  };

  const initials = (user?.name || "TG")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");

  const navItems = [
    { href: "/", label: "Home", icon: Home, roles: ["customer", "admin"] },
    { href: "/genie", label: "AI Genie", icon: Sparkles, roles: ["customer", "admin"], pill: "Live" },
    { href: "/restaurants", label: "Explore Restaurants", icon: Compass, roles: ["customer", "admin"] },
    { href: "/cart", label: "My Cart", icon: ShoppingBag, roles: ["customer", "admin"], badge: cartCount },
    { href: "/orders", label: "My Orders", icon: Package, roles: ["customer", "admin"] },
    { href: "/profile", label: "My Profile", icon: User, roles: ["customer", "admin"] },
    { href: "/admin", label: "Admin Console", icon: ShieldCheck, roles: ["admin"] },
  ].filter((item) => (user ? item.roles.includes(user.role) : item.roles.includes("customer")));

  const showFloatingGenie = pathname !== "/genie" && pathname !== "/admin";

  return (
    <div className="min-h-screen flex bg-background text-primary-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside
        aria-label="Main sidebar"
        className="hidden lg:flex w-[260px] bg-surface border-r border-border flex-col justify-between p-4 shrink-0 sticky top-0 h-screen"
      >
        <div className="flex flex-col gap-6 overflow-y-auto">
          <Link href="/" className="group flex items-center gap-2.5 px-2 pt-1">
            <motion.div
              whileHover={{ rotate: 6, scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
              transition={SPRING_SNAPPY}
              className="w-10 h-10 rounded-xl overflow-hidden shadow-sm shrink-0"
            >
              <img src="/logo.jpg" alt="Twiggy Genie" className="w-full h-full object-cover" />
            </motion.div>
            <div className="min-w-0">
              <p className="font-display font-bold text-[18px] text-primary-text leading-tight truncate group-hover:text-primary transition-colors">
                Twiggy Genie
              </p>
              <p className="text-[11px] font-semibold text-text-muted truncate">
                {user?.role === "admin" && pathname.startsWith("/admin") ? "Admin Console" : "AI Food Concierge"}
              </p>
            </div>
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
                  className={`relative flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    active ? "text-on-primary-container" : "text-text-muted hover:text-primary-text hover:bg-surface-hover"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-xl bg-primary-container"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${item.href === "/genie" && !active ? "text-secondary" : ""}`} />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.pill && (
                    <span className="relative z-10 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container shrink-0">
                      {item.pill}
                    </span>
                  )}
                  {typeof item.badge === "number" && item.badge > 0 && (
                    <span className="relative z-10 inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-full bg-accent text-on-accent text-[11px] font-bold tabular-nums shrink-0">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-border pt-3 space-y-1">
          <Link
            href="/help"
            aria-current={pathname === "/help" ? "page" : undefined}
            className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
              pathname === "/help"
                ? "bg-primary-container text-on-primary-container"
                : "text-text-muted hover:bg-surface-hover hover:text-primary-text"
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>Help & Support</span>
          </Link>
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-semibold text-text-muted hover:bg-error-container hover:text-on-error-container rounded-xl transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <motion.div
              initial={{ x: -280, opacity: 0.8 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0.8 }}
              transition={SPRING_SNAPPY}
              className="relative z-10 w-[260px] bg-surface h-full p-4 flex flex-col justify-between border-r border-border shadow-2xl"
            >
              <div>
                <div className="flex items-center justify-between mb-6 px-1">
                  <span className="font-display font-bold text-lg text-primary-text">Twiggy Genie</span>
                  <button
                    type="button"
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
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                          active ? "bg-primary-container text-on-primary-container" : "text-primary-text hover:bg-background"
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4" />
                          {item.label}
                        </span>
                        {typeof item.badge === "number" && item.badge > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-accent text-on-accent text-[11px] font-bold">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                  <Link
                    href="/help"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold text-primary-text hover:bg-background"
                  >
                    <HelpCircle className="w-4 h-4" />
                    Help & Support
                  </Link>
                </nav>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 px-3 py-2.5 text-sm font-semibold text-text-muted hover:text-error rounded-xl transition"
                >
                  <LogOut className="w-4 h-4" />
                  Logout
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

      {/* Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-surface/95 backdrop-blur-sm border-b border-border px-4 lg:px-8 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              type="button"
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
              <h1 className="font-display font-bold text-base sm:text-lg text-primary-text truncate leading-tight">
                {title}
              </h1>
              {subtitle && <p className="text-[11px] sm:text-xs text-text-muted truncate">{subtitle}</p>}
            </motion.div>
            {user && (
              <Link
                href="/profile"
                className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-subtle border border-border text-on-primary-container text-xs font-semibold hover:border-border-strong transition shrink-0"
              >
                <MapPin className="w-3.5 h-3.5 text-primary" />
                <span>{user.city}, India</span>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <form onSubmit={handleGlobalSearch} role="search" className="hidden md:flex relative items-center w-52 lg:w-64">
              <Search className="w-4 h-4 text-text-muted absolute left-3 pointer-events-none" />
              <input
                type="search"
                aria-label="Search restaurants or dishes"
                value={topSearch}
                onChange={(e) => setTopSearch(e.target.value)}
                placeholder="Search restaurants..."
                className="w-full h-9 pl-9 pr-3 rounded-full bg-background border border-border text-xs text-primary-text placeholder:text-text-muted focus:bg-surface focus:border-primary focus:outline-none transition"
              />
            </form>

            <motion.button
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              onClick={toggleTheme}
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              title={dark ? "Light mode" : "Dark mode"}
              className="w-9 h-9 rounded-full border border-border bg-surface hover:bg-surface-subtle inline-flex items-center justify-center text-primary-text transition shrink-0"
            >
              {dark ? <Sun className="w-4 h-4 text-accent" /> : <Moon className="w-4 h-4 text-primary" />}
            </motion.button>

            {user && (
              <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-primary-container text-primary text-xs font-semibold tabular-nums">
                ₹{user.default_budget}
              </span>
            )}

            <Link
              href="/help#notification-center"
              aria-label="Notifications and Help"
              className="relative w-9 h-9 rounded-full border border-border bg-surface hover:bg-surface-subtle inline-flex items-center justify-center text-primary-text shrink-0 transition"
            >
              <Bell className="w-4 h-4" />
            </Link>

            {user && (
              <Link
                href="/profile"
                aria-label={`${user.name} profile`}
                title={`${user.name} (${user.diet.toUpperCase()})`}
                className="w-9 h-9 rounded-full bg-primary text-on-primary font-display font-bold text-xs flex items-center justify-center border-2 border-primary-container shrink-0"
              >
                {initials}
              </Link>
            )}
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 pb-24 lg:p-8 lg:pb-8 overflow-y-auto overflow-x-hidden">
          <PageTransition key={pathname}>{children}</PageTransition>
        </main>
      </div>

      {/* Zomato/Swiggy-style Mobile Bottom Tab Bar */}
      <nav
        aria-label="Bottom mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
      >
        <div className="grid grid-cols-5 h-16">
          {[
            { href: "/", label: "Home", icon: Home },
            { href: "/restaurants", label: "Explore", icon: Compass },
            { href: "/genie", label: "Genie", icon: Sparkles },
            { href: "/cart", label: "Cart", icon: ShoppingBag, badge: cartCount },
            { href: "/orders", label: "Orders", icon: Package },
          ].map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  active ? "text-primary font-semibold" : "text-secondary-text hover:text-primary-text"
                }`}
              >
                <span className={`relative p-1 rounded-xl ${active ? "bg-primary-container" : ""}`}>
                  <Icon className="w-5 h-5" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  ) : null}
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {showFloatingGenie && (
        <Link
          href="/genie"
          aria-label="Open Genie AI Assistant"
          className="hidden lg:inline-flex fixed bottom-5 right-5 z-30 items-center gap-2 px-4 py-2.5 rounded-full bg-primary text-on-primary hover:bg-primary-hover shadow-lg shadow-primary/25 transition-transform hover:-translate-y-0.5 text-sm font-semibold"
        >
          <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
          <Sparkles className="w-4 h-4" />
          <span className="hidden sm:inline">Ask Genie</span>
        </Link>
      )}
    </div>
  );
}
