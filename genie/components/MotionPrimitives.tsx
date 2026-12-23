"use client";

import React, { useEffect, useState } from "react";
import { MotionConfig, motion, useSpring, useTransform } from "framer-motion";

export const SPRING_SNAPPY = { type: "spring" as const, stiffness: 420, damping: 32 };
export const SPRING_SOFT = { type: "spring" as const, stiffness: 260, damping: 26 };
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

export function PageTransition({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerGrid({
  children,
  className = "",
  stagger = 0.045,
}: {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: stagger } },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.34, ease: EASE_OUT },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedNumber({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  className = "",
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  className?: string;
}) {
  const spring = useSpring(0, { stiffness: 90, damping: 20, mass: 0.8 });
  const display = useTransform(spring, (v) =>
    decimals > 0 ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-IN")
  );
  const [rendered, setRendered] = useState(
    decimals > 0 ? (0).toFixed(decimals) : "0"
  );

  useEffect(() => {
    spring.set(Number.isFinite(value) ? value : 0);
  }, [spring, value]);

  useEffect(() => {
    const unsub = display.on("change", (latest) => setRendered(latest));
    return () => unsub();
  }, [display]);

  return (
    <span className={className}>
      {prefix}
      {rendered}
      {suffix}
    </span>
  );
}

export function LivePulseDot({
  tone = "success",
  size = "sm",
}: {
  tone?: "success" | "primary" | "warning" | "error";
  size?: "sm" | "md";
}) {
  const colorMap = {
    success: "bg-success text-success",
    primary: "bg-primary text-primary",
    warning: "bg-warning text-warning",
    error: "bg-error text-error",
  };
  const dim = size === "md" ? "w-2.5 h-2.5" : "w-2 h-2";
  return <span className={`relative inline-block rounded-full pulse-ring shrink-0 ${dim} ${colorMap[tone]}`} aria-hidden="true" />;
}

export function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1.5 py-0.5" aria-label="Genie is thinking">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-2 h-2 rounded-full bg-primary"
          animate={{ y: [0, -5, 0], opacity: [0.45, 1, 0.45] }}
          transition={{ duration: 0.85, repeat: Infinity, delay: i * 0.14, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}

const LIFECYCLE_STEPS = [
  { key: "PLACED", label: "Placed" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "PREPARING", label: "Preparing" },
  { key: "OUT_FOR_DELIVERY", label: "On the way" },
  { key: "DELIVERED", label: "Delivered" },
];

export function OrderProgressTrack({ status }: { status: string }) {
  if (status === "CANCELLED") {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-error-container border border-error/25 text-xs font-semibold text-error">
        <span className="w-2 h-2 rounded-full bg-error" />
        Order Cancelled
      </div>
    );
  }
  const activeIdx = Math.max(
    0,
    LIFECYCLE_STEPS.findIndex((s) => s.key === status)
  );
  const pct = (activeIdx / (LIFECYCLE_STEPS.length - 1)) * 100;

  return (
    <div className="pt-1 pb-0.5">
      <div className="relative h-1.5 bg-surface-subtle rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-primary via-secondary to-accent"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.6, ease: EASE_OUT }}
        />
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1 text-[10px]">
        {LIFECYCLE_STEPS.map((step, i) => {
          const done = i <= activeIdx;
          const current = i === activeIdx;
          return (
            <div key={step.key} className={`flex flex-col ${i === 0 ? "items-start" : i === 4 ? "items-end" : "items-center"}`}>
              <div className="flex items-center gap-1">
                {current && status !== "DELIVERED" ? (
                  <LivePulseDot tone="primary" size="sm" />
                ) : (
                  <span
                    className={`w-2 h-2 rounded-full transition-colors ${
                      done ? "bg-primary" : "bg-border-strong"
                    }`}
                  />
                )}
              </div>
              <span
                className={`mt-1 truncate max-w-full ${
                  current
                    ? "font-bold text-primary"
                    : done
                    ? "font-semibold text-primary-text"
                    : "text-secondary-text"
                }`}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProgressBar({
  pct,
  colorClass = "bg-gradient-to-r from-primary to-secondary",
  heightClass = "h-2",
}: {
  pct: number;
  colorClass?: string;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className={`w-full ${heightClass} bg-surface-subtle rounded-full overflow-hidden`}>
      <motion.div
        className={`h-full rounded-full ${colorClass}`}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.75, ease: EASE_OUT }}
      />
    </div>
  );
}
