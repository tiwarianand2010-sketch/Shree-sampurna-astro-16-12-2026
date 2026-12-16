import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

interface BrandTransitionOverlayProps {
  triggerKey: number;
  theme?: 'light' | 'dark';
}

export const BrandTransitionOverlay: React.FC<BrandTransitionOverlayProps> = ({
  triggerKey,
  theme = 'light',
}) => {
  const [visible, setVisible] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setVisible(true);
    const durationMs = prefersReducedMotion ? 260 : 1020;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [triggerKey, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return (
      <AnimatePresence>
        {visible && (
          <motion.div
            key={`reduced-${triggerKey}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.35 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className={`no-print fixed inset-0 z-40 pointer-events-none ${
              theme === 'dark' ? 'bg-[#12100E]' : 'bg-[#FAF6EE]'
            }`}
          />
        )}
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key={triggerKey}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className={`no-print fixed inset-0 z-40 pointer-events-none flex items-center justify-center backdrop-blur-[1.5px] ${
            theme === 'dark' ? 'bg-[#12100E]/55' : 'bg-[#FAF6EE]/50'
          }`}
        >
          <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center select-none">
            {/* Darkening Radial Aura Behind & Over Logo */}
            <motion.div
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="absolute inset-2 rounded-full bg-[radial-gradient(circle,rgba(30,8,8,0.82)_0%,rgba(66,14,14,0.52)_52%,transparent_76%)]"
            />

            {/* Logo Transition: Faded -> Deep Dark Emblem */}
            <motion.img
              src="./assets/images/logo.png"
              alt=""
              decoding="async"
              initial={{
                opacity: 0.14,
                scale: 0.9,
                filter: 'brightness(1.45) contrast(0.75) saturate(0.35)',
              }}
              animate={{
                opacity: 0.96,
                scale: 1,
                filter:
                  'brightness(0.42) contrast(1.38) saturate(1.15) drop-shadow(0 8px 22px rgba(32,8,8,0.62))',
              }}
              exit={{
                opacity: 0,
                scale: 1.03,
              }}
              transition={{
                duration: 0.42,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="w-36 h-36 sm:w-44 sm:h-44 object-contain"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />

            {/* Writing Text Reveal Over Darkened Logo */}
            <div className="absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
              <div className="relative inline-flex items-center justify-center">
                <motion.span
                  initial={{ clipPath: 'inset(0 100% 0 0)', opacity: 0.85 }}
                  animate={{ clipPath: 'inset(0 0% 0 0)', opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    delay: 0.22,
                    duration: 0.48,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="font-devanagari font-bold text-[15px] sm:text-[18px] leading-[1.5] py-0.5 text-[#FFE89E] whitespace-nowrap tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]"
                  style={{
                    textShadow:
                      '0 2px 10px rgba(0, 0, 0, 0.92), 0 0 16px rgba(110, 20, 20, 0.85)',
                  }}
                >
                  श्री सम्पूर्ण एस्ट्रोलॉजी
                </motion.span>

                {/* Subtle Golden Stylus Glint Following the Writing Edge */}
                <motion.span
                  initial={{ opacity: 0, x: -72 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                    x: [-72, -16, 48, 76],
                  }}
                  transition={{
                    delay: 0.22,
                    duration: 0.48,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-[#FFF5C0] shadow-[0_0_12px_3px_rgba(245,208,118,0.95)]"
                />
              </div>

              {/* Calligraphic Golden Underline Flourish */}
              <motion.div
                initial={{ scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 0.95 }}
                exit={{ opacity: 0 }}
                transition={{
                  delay: 0.42,
                  duration: 0.34,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="mt-1 w-32 sm:w-36 h-[1.5px] origin-center bg-gradient-to-r from-transparent via-[#F5D076] to-transparent"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
