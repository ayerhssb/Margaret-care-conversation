"use client";

import type { EmotionType } from "@/lib/types";

const EMOTION_META: Record<
  EmotionType,
  { label: string; dotClass: string; badgeClass: string }
> = {
  comfortable: {
    label: "Comfortable",
    dotClass: "bg-emerald-600",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  trusting: {
    label: "Trusting",
    dotClass: "bg-[#4f6f5c]",
    badgeClass: "bg-[#e6eee9] text-[#2f4939] border-[#c5d8cc]",
  },
  hesitant: {
    label: "Hesitant",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  worried: {
    label: "Worried",
    dotClass: "bg-orange-500",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  confused: {
    label: "Confused",
    dotClass: "bg-slate-500",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  upset: {
    label: "Upset",
    dotClass: "bg-rose-500",
    badgeClass: "bg-rose-50 text-rose-800 border-rose-200",
  },
};

export function EmotionIndicator({ emotion }: { emotion: EmotionType }) {
  const meta = EMOTION_META[emotion] || EMOTION_META.hesitant;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors ${meta.badgeClass}`}
      title="Margaret's current emotional state"
    >
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
      {meta.label}
    </span>
  );
}
