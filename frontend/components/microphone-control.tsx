"use client";

import { Loader2, Mic, MicOff, Square, Volume2 } from "lucide-react";
import type { SpeechRecognitionStatus } from "@/hooks/use-speech-recognition";

interface MicrophoneControlProps {
  status: SpeechRecognitionStatus;
  isProcessing: boolean;
  isMargaretSpeaking: boolean;
  isDisabled: boolean;
  onStart: () => void;
  onStop: () => void;
}

export function MicrophoneControl({
  status,
  isProcessing,
  isMargaretSpeaking,
  isDisabled,
  onStart,
  onStop,
}: MicrophoneControlProps) {
  const isListening = status === "listening";
  const isUnsupported = status === "unsupported";

  const statusLabel = isUnsupported
    ? "Voice input unavailable"
    : isProcessing
      ? "Processing..."
      : isListening
        ? "Listening... Click to stop"
        : isMargaretSpeaking
          ? "Margaret is speaking"
          : status === "error"
            ? "Mic unavailable — type below"
            : "Speak to Margaret";

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={isDisabled || isUnsupported || isProcessing}
        onClick={isListening ? onStop : onStart}
        aria-label={statusLabel}
        title={statusLabel}
        className={`relative inline-flex h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-[#4f6f5c]/40 disabled:cursor-not-allowed disabled:opacity-50 ${
          isListening
            ? "bg-rose-600 text-white hover:bg-rose-700 shadow-sm"
            : isUnsupported || status === "error"
              ? "bg-[#f2ebe0] text-[#5e6661] border border-[#e4ddd0]"
              : "bg-[#e6eee9] text-[#2f4939] border border-[#c8d8ce] hover:bg-[#d7e5dc]"
        }`}
      >
        {isProcessing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isListening ? (
          <>
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-500" />
            </span>
            <Square className="h-4 w-4 fill-current" />
          </>
        ) : isUnsupported || status === "error" ? (
          <MicOff className="h-4 w-4" />
        ) : isMargaretSpeaking ? (
          <Volume2 className="h-4 w-4" />
        ) : (
          <Mic className="h-4 w-4" />
        )}
        <span className="hidden sm:inline">{isListening ? "Stop" : "Speak"}</span>
      </button>
    </div>
  );
}
