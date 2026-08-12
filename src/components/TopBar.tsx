"use client";

import { motion } from "framer-motion";
import { useClock } from "@/hooks/useClock";

interface TopBarProps {
  onlineCount: number;
}

export default function TopBar({ onlineCount }: TopBarProps) {
  const time = useClock();

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center px-3 py-3 sm:px-6 sm:py-5"
    >
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-charcoal/60 px-3 py-1.5 text-xs font-medium text-cream/90 backdrop-blur-md sm:px-4 sm:py-2 sm:text-sm">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-mustard">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span suppressHydrationWarning>{time ?? "--:--"}</span>
      </div>

      <div className="pointer-events-auto absolute left-1/2 top-3 -translate-x-1/2 sm:top-5">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-charcoal/60 px-3 py-1.5 text-xs font-medium text-cream/90 backdrop-blur-md sm:px-4 sm:py-2 sm:text-sm">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mutedgreen opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-mutedgreen" />
          </span>
          <span>{onlineCount} online</span>
        </div>
      </div>
    </motion.header>
  );
}
