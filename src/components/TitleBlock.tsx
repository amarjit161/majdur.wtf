"use client";

import { motion } from "framer-motion";

interface TitleBlockProps {
  onJoin: () => void;
  hasJoined: boolean;
}

export default function TitleBlock({ onJoin, hasJoined }: TitleBlockProps) {
  return (
    <div className="relative z-20 flex min-h-0 flex-1 flex-col items-center overflow-hidden px-4 text-center sm:justify-between sm:pt-14 sm:pb-44">
      {/* The background artwork is clean (no baked-in title), so this is
          the only "LABOUR CHOWK" on screen — drawn directly over the scene,
          no backdrop panel, just the brush font's own shadow/outline. On
          mobile it's positioned independently (absolute, fixed offset from
          the top) rather than flowing after TopBar, so its spacing from the
          top pills doesn't depend on TopBar's own height. Desktop keeps the
          original flex/justify-between flow, untouched. */}
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
        className="absolute inset-x-0 top-[92px] flex flex-col items-center gap-1 px-4 sm:static sm:top-auto"
      >
        <p className="devanagari-script text-sm text-mustard-light sm:text-lg">
          पुराने गाने, नई महफ़िल
        </p>
        <h1 className="brush-title text-5xl leading-[0.9] text-cream sm:text-7xl">LABOUR</h1>
        <h1 className="brush-title text-5xl leading-[0.9] text-mustard sm:text-7xl">CHOWK</h1>
      </motion.div>

      {/* Brand kicker + join CTA. A soft backdrop panel keeps this small
          pill/button legible no matter what part of the scene is behind
          it — this is a distinct, small UI control, not the title. Also
          independently positioned on mobile: fixed distance from the
          bottom, immediately above the player, regardless of the title's
          position above it. */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="absolute bottom-[170px] left-1/2 flex w-max -translate-x-1/2 flex-col items-center gap-4 rounded-3xl bg-charcoal/35 px-8 py-5 backdrop-blur-sm sm:static sm:bottom-auto sm:left-auto sm:w-auto sm:translate-x-0"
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
