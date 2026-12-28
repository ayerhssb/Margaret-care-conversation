"use client";

import { motion } from "framer-motion";

interface MargaretAvatarProps {
  isSpeaking?: boolean;
  size?: "sm" | "md" | "lg";
}

export function MargaretAvatar({ isSpeaking = false, size = "md" }: MargaretAvatarProps) {
  const dimensions =
    size === "lg" ? "h-20 w-20" : size === "sm" ? "h-9 w-9" : "h-12 w-12";

  return (
    <div className="relative inline-flex items-center justify-center shrink-0">
      {isSpeaking && (
        <motion.span
          className="absolute inset-0 rounded-full border-2 border-[#4f6f5c]/50"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 1.25, opacity: 0 }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
        />
      )}
      <div
        className={`${dimensions} rounded-full bg-[#e6eee9] border border-[#c8d8ce] flex items-center justify-center overflow-hidden shadow-xs`}
        aria-label="Illustrated avatar representing Margaret"
      >
        {/* Respectful, warm illustrated avatar placeholder (fictional character) */}
        <svg
          viewBox="0 0 64 64"
          className="h-full w-full"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect width="64" height="64" fill="#E6EEE9" />
          {/* Silver hair bun & soft waves */}
          <circle cx="32" cy="14" r="8" fill="#D5D8DC" />
          <path
            d="M18 28C18 19.5 24 14 32 14C40 14 46 19.5 46 28V34H18V28Z"
            fill="#E2E5E9"
          />
          {/* Shoulders / cardigan */}
          <path
            d="M14 60C14 49 21.5 43 32 43C42.5 43 50 49 50 60H14Z"
            fill="#5C7A67"
          />
          <path d="M27 43L32 50L37 43H27Z" fill="#FAF7F2" />
          {/* Face */}
          <circle cx="32" cy="29" r="11" fill="#F5DEC9" />
          {/* Glasses */}
          <circle cx="27.5" cy="28.5" r="3.2" stroke="#5E6661" strokeWidth="1.2" />
          <circle cx="36.5" cy="28.5" r="3.2" stroke="#5E6661" strokeWidth="1.2" />
          <line x1="30.7" y1="28.5" x2="33.3" y2="28.5" stroke="#5E6661" strokeWidth="1.2" />
          {/* Gentle expression */}
          <path
            d="M28.5 34.5C29.7 35.7 34.3 35.7 35.5 34.5"
            stroke="#8B6A58"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
}
