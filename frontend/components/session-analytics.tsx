"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Cpu } from "lucide-react";
import type { TokenUsage } from "@/lib/types";

interface SessionAnalyticsProps {
  turns: number;
  lastLatencyMs: number | null;
  usedFallback: boolean;
  voiceInputSupported: boolean;
  voiceOutputSupported: boolean;
  lastTokenUsage: TokenUsage | null;
}

export function SessionAnalytics({
  turns,
  lastLatencyMs,
  usedFallback,
  voiceInputSupported,
  voiceOutputSupported,
  lastTokenUsage,
}: SessionAnalyticsProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-xl border border-[#e4ddd0] bg-[#f7f3eb] text-xs text-[#5e6661]">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between px-3.5 py-2 font-medium hover:text-[#2c302e] transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <Cpu className="h-3.5 w-3.5 text-[#4f6f5c]" />
          Session Technical Info
        </span>
        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {expanded && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 border-t border-[#e4ddd0] px-3.5 py-2.5">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#7a827d]">
              Conversation Turns
            </span>
            <span className="font-semibold text-[#2c302e]">{turns}</span>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#7a827d]">
              Last AI Latency
            </span>
            <span className="font-semibold text-[#2c302e]">
              {lastLatencyMs !== null ? `${lastLatencyMs} ms` : "—"}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#7a827d]">
              AI Mode
            </span>
            <span className="font-semibold text-[#2c302e]">
              {usedFallback ? "Scripted Fallback" : "Groq"}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#7a827d]">
              Voice Input (STT)
            </span>
            <span className="font-semibold text-[#2c302e]">
              {voiceInputSupported ? "Supported" : "Unavailable"}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#7a827d]">
              Voice Output (TTS)
            </span>
            <span className="font-semibold text-[#2c302e]">
              {voiceOutputSupported ? "Available" : "Unavailable"}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#7a827d]">
              Last Turn Tokens
            </span>
            <span className="font-semibold text-[#2c302e]">
              {lastTokenUsage?.total_tokens != null
                ? `${lastTokenUsage.total_tokens} (in: ${lastTokenUsage.prompt_tokens ?? "?"} / out: ${lastTokenUsage.candidates_tokens ?? "?"})`
                : "Not reported"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
