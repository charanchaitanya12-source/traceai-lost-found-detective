import React from 'react'
import { motion } from 'framer-motion'
import { Play, Sparkles } from 'lucide-react'

interface FloatingDemoTriggerProps {
  onClick: () => void
}

export const FloatingDemoTrigger: React.FC<FloatingDemoTriggerProps> = ({ onClick }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.45, duration: 0.35 }}
      className="fixed bottom-5 right-5 z-30"
    >
      <button
        type="button"
        onClick={onClick}
        className="group relative inline-flex items-center gap-2.5 rounded-full border border-indigo-400/50 bg-slate-900 px-4 py-3 text-xs sm:text-sm font-bold text-white shadow-2xl shadow-indigo-900/30 transition hover:bg-indigo-600 hover:border-indigo-300 active:scale-[0.97] cursor-pointer"
      >
        <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-indigo-500 text-white group-hover:bg-white group-hover:text-indigo-600 transition">
          <Play className="h-3.5 w-3.5 fill-current ml-0.5" aria-hidden="true" />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full bg-indigo-400 animate-ping opacity-40"
          />
        </span>
        <span>DEMO MODE: Watch AI Solve a Case</span>
        <Sparkles className="h-4 w-4 text-amber-300 hidden sm:inline" aria-hidden="true" />
      </button>
    </motion.div>
  )
}

