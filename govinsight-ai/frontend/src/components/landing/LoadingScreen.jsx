import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LOADING_STEPS = [
  { progress: 20, text: 'INITIALIZING SECURE REPOSITORY & DIID PROTOCOLS...' },
  { progress: 45, text: 'CONNECTING NATIONAL INFRASTRUCTURE MONITORING...' },
  { progress: 70, text: 'CALIBRATING ISOLATION FOREST ANOMALY ENGINES...' },
  { progress: 90, text: 'SYNCING REAL-TIME EXPENDITURE & GEOSPATIAL FEEDS...' },
  { progress: 100, text: 'SYSTEM VERIFIED. LAUNCHING GOVINSIGHT AI...' },
];

export default function LoadingScreen({ onComplete, minDuration = 2200 }) {
  const [progress, setProgress] = useState(0);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    const startTime = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const rawProgress = Math.min(100, Math.floor((elapsed / minDuration) * 100));

      setProgress(rawProgress);

      if (rawProgress < 25) {
        setCurrentStepIdx(0);
      } else if (rawProgress < 50) {
        setCurrentStepIdx(1);
      } else if (rawProgress < 75) {
        setCurrentStepIdx(2);
      } else if (rawProgress < 95) {
        setCurrentStepIdx(3);
      } else {
        setCurrentStepIdx(4);
      }

      if (rawProgress >= 100) {
        clearInterval(interval);
        setTimeout(() => {
          setIsFinishing(true);
          setTimeout(() => {
            if (onComplete) onComplete();
          }, 600);
        }, 300);
      }
    }, 25);

    return () => clearInterval(interval);
  }, [minDuration, onComplete]);

  return (
    <AnimatePresence>
      {!isFinishing && (
        <motion.div
          key="loading-screen"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02, filter: 'blur(8px)' }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[99999] bg-gradient-to-b from-[#0e2347] via-[#0b1b36] to-[#071326] flex flex-col items-center justify-center overflow-hidden select-none"
        >
          {/* Subtle Parliament Backdrop */}
          <div className="absolute inset-0 pointer-events-none opacity-[0.08]">
            <img
              src="/images/parliament_bg.png"
              alt=""
              className="w-full h-full object-cover mix-blend-luminosity filter contrast-125"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071326] via-transparent to-[#0e2347]" />
          </div>

          {/* Central Content */}
          <div className="relative z-10 flex flex-col items-center px-4 max-w-lg w-full text-center">

            {/* Emblem Image Container */}
            <div className="relative mb-8">
              {/* National Emblem Artwork */}
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl p-1 bg-white/5 shadow-2xl shadow-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center overflow-hidden"
              >
                <img
                  src="/images/ashok_pillar.png"
                  alt="Government of India Emblem"
                  className="w-full h-full object-cover rounded-xl filter drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
                />
              </motion.div>
            </div>

            {/* Brand Title */}
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="mb-8"
            >
              <div className="flex items-center justify-center gap-1.5">
                <span className="text-3xl sm:text-4xl font-display font-extrabold text-white tracking-tight">
                  GovInsight
                </span>
                <span className="text-3xl sm:text-4xl font-display font-extrabold text-emerald-400">
                  AI
                </span>
              </div>
              <p className="text-[11px] sm:text-xs font-semibold text-gray-300 uppercase tracking-[0.25em] mt-1.5">
                TRANSPARENT PROJECTS. STRONGER INDIA.
              </p>
            </motion.div>

            {/* Progress Bar Container */}
            <div className="w-full max-w-md bg-white/10 rounded-full h-2 p-0.5 mb-4 backdrop-blur-sm border border-white/10 relative overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-white to-emerald-400 relative shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                style={{ width: `${progress}%` }}
                transition={{ ease: 'linear' }}
              >
                {/* Shimmer effect inside bar */}
                <motion.div
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/60 to-transparent w-1/2"
                />
              </motion.div>
            </div>

            {/* Counter and Status */}
            <div className="w-full max-w-md flex items-center justify-between text-xs text-gray-400 px-1 mb-2 font-mono">
              <span className="truncate max-w-[80%] text-left text-gray-300 font-sans tracking-wide">
                {LOADING_STEPS[currentStepIdx]?.text}
              </span>
              <span className="font-bold text-emerald-400 ml-2">
                {progress}%
              </span>
            </div>

          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
