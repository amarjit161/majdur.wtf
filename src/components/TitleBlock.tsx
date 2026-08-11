"use client";

import { motion } from "framer-motion";

interface TitleBlockProps {
  onJoin: () => void;
  hasJoined: boolean;
}

export default function TitleBlock({ onJoin, hasJoined }: TitleBlockProps) {
  return (
    <div className="relative z-20 flex min-h-0 flex-1 flex-col items-center justify-end overflow-hidden px-4 pb-36 text-center sm:pb-44">
      {/* The title, subtitle, and shop signage are already painted into the
          background artwork itself, so this block only adds the bits that
          aren't: the brand kicker and the interactive join CTA. A soft
          backdrop panel keeps both legible no matter what part of the
          artwork ends up behind them at a given screen size. */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="flex flex-col items-center gap-4 rounded-3xl bg-charcoal/35 px-8 py-5 backdrop-blur-sm"
      >
        <span className="rounded-full border border-mustard/40 bg-charcoal/50 px-4 py-1 text-[11px] font-semibold tracking-[0.3em] text-mustard-light backdrop-blur-sm sm:text-xs">
          MAJDUR.WTF
        </span>

        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          onClick={onJoin}
          className="hindi-text rounded-full bg-brick px-6 py-2.5 text-sm font-semibold text-cream shadow-lg shadow-black/30 ring-1 ring-white/10 transition hover:bg-burnt sm:text-base"
        >
          {hasJoined ? "🎧 महफ़िल चालू है" : "🎧 आओ, सुनो और जुड़ें"}
        </motion.button>
      </motion.div>
    </div>
  );
}
