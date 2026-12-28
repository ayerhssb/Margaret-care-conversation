"use client";

import { motion } from "framer-motion";
import { Volume2 } from "lucide-react";
import type { ChatMessageItem } from "@/lib/types";
import { MargaretAvatar } from "./margaret-avatar";

interface ChatMessageProps {
  message: ChatMessageItem;
  onReplay?: (text: string) => void;
  speechSupported?: boolean;
}

export function ChatMessage({
  message,
  onReplay,
  speechSupported = false,
}: ChatMessageProps) {
  const isMargaret = message.role === "margaret";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`flex gap-3 ${isMargaret ? "justify-start" : "justify-end"}`}
    >
      {isMargaret && <MargaretAvatar size="sm" />}

      <div
        className={`max-w-[82%] sm:max-w-[74%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs ${
          isMargaret
            ? "bg-white border border-[#e4ddd0] text-[#2c302e] rounded-tl-sm"
            : "bg-[#4f6f5c] text-white rounded-tr-sm"
        }`}
      >
        <div className="flex items-center justify-between gap-3 mb-1">
          <span
            className={`text-[11px] font-semibold uppercase tracking-wide ${
              isMargaret ? "text-[#5e6661]" : "text-white/80"
            }`}
          >
            {isMargaret ? "Margaret" : "You (Student)"}
          </span>

          {isMargaret && speechSupported && onReplay && (
            <button
              type="button"
              onClick={() => onReplay(message.content)}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-[#5e6661] hover:bg-[#f2ebe0] hover:text-[#2c302e] transition-colors"
              title="Replay Margaret's voice"
              aria-label="Replay Margaret's voice"
            >
              <Volume2 className="h-3 w-3" />
              Replay
            </button>
          )}
        </div>

        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </motion.div>
  );
}
