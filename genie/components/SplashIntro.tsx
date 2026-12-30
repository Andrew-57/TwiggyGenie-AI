"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function SplashIntro() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("tg_splash_done") === "1") return;
    setVisible(true);
    const timer = window.setTimeout(() => {
      sessionStorage.setItem("tg_splash_done", "1");
      setVisible(false);
    }, 950);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="tg-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#4E0078] via-[#6A1B9A] to-[#8E44AD]"
          aria-label="Loading Twiggy Genie"
        >
          {/* Ambient glow orbs */}
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 0.45, scale: 1.25 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
            className="absolute w-96 h-96 rounded-full bg-[#FF8A3D] blur-3xl -top-24 -right-24 pointer-events-none"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 0.35, scale: 1.2 }}
            transition={{ duration: 1.4, ease: "easeOut" }}
            className="absolute w-80 h-80 rounded-full bg-[#FCECFF] blur-3xl -bottom-24 -left-24 pointer-events-none"
          />

          {/* Center Lockup: Logo pops in, name emerges from the logo */}
          <div className="relative flex flex-col sm:flex-row items-center gap-5 px-6">
            <motion.div
              initial={{ scale: 0.4, opacity: 0, rotate: -10 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 280, damping: 20, duration: 0.35 }}
              className="relative shrink-0"
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1.25, opacity: [0, 0.6, 0] }}
                transition={{ duration: 1.3, delay: 0.25, ease: "easeOut" }}
                className="absolute inset-0 rounded-3xl bg-[#FF8A3D]"
              />
              <img
                src="/logo.jpg"
                alt="Twiggy Genie logo"
                className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover shadow-2xl border-2 border-white/30"
              />
            </motion.div>

            <div className="overflow-hidden text-center sm:text-left">
              <motion.h1
                initial={{ x: -56, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.38, delay: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="font-display font-bold text-4xl sm:text-5xl text-white tracking-tight leading-tight drop-shadow-sm"
              >
                Twiggy{" "}
                <span className="text-[#FF8A3D]">Genie</span>
              </motion.h1>
              <motion.p
                initial={{ x: -36, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                transition={{ duration: 0.32, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="text-sm sm:text-base font-semibold text-[#FCECFF]/90 mt-1 tracking-wide"
              >
                Your AI Food Concierge
              </motion.p>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
