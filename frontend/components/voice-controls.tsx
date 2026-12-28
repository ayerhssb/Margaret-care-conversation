"use client";

import { RotateCcw, Square, Volume2, VolumeX } from "lucide-react";

interface VoiceControlsProps {
  isSupported: boolean;
  isSpeaking: boolean;
  isMuted: boolean;
  hasLastMessage: boolean;
  onToggleMute: () => void;
  onStop: () => void;
  onReplayLast: () => void;
}

export function VoiceControls({
  isSupported,
  isSpeaking,
  isMuted,
  hasLastMessage,
  onToggleMute,
  onStop,
  onReplayLast,
}: VoiceControlsProps) {
  if (!isSupported) {
    return (
      <span className="text-xs text-[#5e6661] bg-[#f2ebe0] px-2.5 py-1 rounded-lg border border-[#e4ddd0]">
        Voice output unavailable
      </span>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onToggleMute}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
          isMuted
            ? "bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100"
            : "bg-white border-[#e4ddd0] text-[#2c302e] hover:bg-[#f2ebe0]"
        }`}
        title={isMuted ? "Unmute Margaret's voice" : "Mute Margaret's voice"}
      >
        {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        <span className="hidden sm:inline">{isMuted ? "Muted" : "Voice On"}</span>
      </button>

      {isSpeaking ? (
        <button
          type="button"
          onClick={onStop}
          className="inline-flex items-center gap-1 rounded-lg border border-[#e4ddd0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#2c302e] hover:bg-[#f2ebe0] transition-colors"
          title="Stop speaking"
        >
          <Square className="h-3 w-3 fill-current" />
          <span className="hidden sm:inline">Stop</span>
        </button>
      ) : (
        <button
          type="button"
          disabled={!hasLastMessage || isMuted}
          onClick={onReplayLast}
          className="inline-flex items-center gap-1 rounded-lg border border-[#e4ddd0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#2c302e] hover:bg-[#f2ebe0] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          title="Replay Margaret's last message"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Replay</span>
        </button>
      )}
    </div>
  );
}
