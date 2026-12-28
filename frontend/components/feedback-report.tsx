"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  Info,
  Loader2,
  MessageSquareQuote,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { generateFeedbackReport } from "@/lib/api";
import {
  clearAllSessionStorage,
  loadFeedbackInput,
} from "@/lib/session-storage";
import type { FeedbackCategory, FeedbackReportResponse } from "@/lib/types";

const STATUS_STYLES: Record<
  FeedbackCategory["status"],
  { label: string; className: string }
> = {
  demonstrated: {
    label: "Demonstrated",
    className: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  developing: {
    label: "Developing",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  needs_attention: {
    label: "Needs Attention",
    className: "bg-orange-50 text-orange-800 border-orange-200",
  },
  not_enough_evidence: {
    label: "Not enough evidence",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
};

export function FeedbackReport() {
  const router = useRouter();
  const [report, setReport] = useState<FeedbackReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const session = loadFeedbackInput();
    if (!session) {
      queueMicrotask(() => {
        if (!cancelled) {
          setIsLoading(false);
          setError("No completed conversation found. Start a new session to practice.");
        }
      });
      return () => {
        cancelled = true;
      };
    }

    generateFeedbackReport({
      sessionId: session.sessionId,
      transcript: session.messages,
      sessionSummary: session.sessionSummary,
      emotionsHistory: session.emotionsHistory,
    })
      .then((res) => {
        if (!cancelled) {
          setReport(res);
          setIsLoading(false);
        }
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setError(
            err.message ||
              "Unable to generate feedback report. Please ensure the backend server is running."
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleStartNewSession = () => {
    clearAllSessionStorage();
    router.push("/");
  };

  if (isLoading) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center px-4 gap-3 text-[#5e6661]">
        <Loader2 className="h-8 w-8 animate-spin text-[#4f6f5c]" />
        <p className="text-sm font-medium">Reviewing your conversation with Margaret...</p>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-[#e4ddd0] bg-white p-6 text-center space-y-4 shadow-xs">
          <AlertCircle className="h-8 w-8 text-amber-600 mx-auto" />
          <h1 className="text-lg font-semibold text-[#2c302e]">Feedback Unavailable</h1>
          <p className="text-sm text-[#5e6661]">{error}</p>
          <button
            type="button"
            onClick={handleStartNewSession}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4f6f5c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3d5748] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Start New Session
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen max-w-4xl mx-auto px-4 py-8 sm:px-6 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4f6f5c]">
              Session Reflection &amp; Feedback
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#2c302e] mt-1">
              Margaret – A Conversation in Care
            </h1>
          </div>

          <button
            type="button"
            onClick={handleStartNewSession}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#4f6f5c] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3d5748] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            Start New Session
          </button>
        </div>

        {/* Fallback notice */}
        {report.fallback_mode && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <span>
              <strong>Fallback Mode Report:</strong> {report.fallback_reason}
            </span>
          </div>
        )}

        {/* Overall Summary */}
        <section className="rounded-2xl border border-[#e4ddd0] bg-white p-6 shadow-xs space-y-2">
          <h2 className="text-base font-semibold text-[#2c302e]">
            Overall Communication Summary
          </h2>
          <p className="text-sm text-[#5e6661] leading-relaxed">
            {report.overall_summary}
          </p>
        </section>

        {/* 5 Categories */}
        <section className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-[#5e6661]">
            Competency Observations
          </h2>
          <div className="grid gap-4">
            {report.categories.map((cat) => {
              const style = STATUS_STYLES[cat.status] || STATUS_STYLES.not_enough_evidence;
              return (
                <div
                  key={cat.category}
                  className="rounded-2xl border border-[#e4ddd0] bg-white p-5 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#2c302e]">
                      {cat.category}
                    </h3>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.className}`}
                    >
                      {style.label}
                    </span>
                  </div>

                  <p className="text-sm text-[#2c302e] leading-relaxed">
                    {cat.observation}
                  </p>

                  <div className="rounded-xl bg-[#faf7f2] border border-[#efe9de] px-3.5 py-2.5 text-xs text-[#5e6661]">
                    <span className="font-semibold text-[#2c302e]">Transcript Evidence: </span>
                    {cat.evidence}
                  </div>

                  {cat.suggestion && (
                    <p className="text-xs text-[#4f6f5c] font-medium">
                      Suggestion: {cat.suggestion}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* What went well & What could be improved */}
        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-2xl border border-[#e4ddd0] bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-semibold text-[#2c302e] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              What Went Well
            </h2>
            {report.what_went_well.length > 0 ? (
              <ul className="space-y-2 text-sm text-[#5e6661] list-disc pl-4">
                {report.what_went_well.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#5e6661]">
                Not enough conversation turns to highlight specific strengths yet.
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-[#e4ddd0] bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-semibold text-[#2c302e] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-600" />
              What Could Be Improved
            </h2>
            {report.what_could_be_improved.length > 0 ? (
              <ul className="space-y-2 text-sm text-[#5e6661] list-disc pl-4">
                {report.what_could_be_improved.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-[#5e6661]">No major improvements flagged.</p>
            )}
          </section>
        </div>

        {/* Try saying this instead */}
        {report.try_saying_instead && (
          <section className="rounded-2xl border border-[#d6e2da] bg-[#f4f8f5] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#2f4939] flex items-center gap-2">
              <MessageSquareQuote className="h-4 w-4" />
              Try Saying This Instead
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 text-sm">
              <div className="rounded-xl bg-white border border-[#e4ddd0] p-3.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5e6661] mb-1">
                  What was said
                </span>
                <p className="text-[#2c302e] italic">
                  &ldquo;{report.try_saying_instead.original_student_statement}&rdquo;
                </p>
              </div>
              <div className="rounded-xl bg-white border border-[#c5d8cc] p-3.5">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#4f6f5c] mb-1">
                  A gentler alternative
                </span>
                <p className="text-[#2c302e] font-medium">
                  &ldquo;{report.try_saying_instead.suggested_alternative}&rdquo;
                </p>
              </div>
            </div>
            <p className="text-xs text-[#5e6661]">
              {report.try_saying_instead.rationale}
            </p>
          </section>
        )}

        {/* Final Reflection */}
        <section className="rounded-2xl border border-[#e4ddd0] bg-[#f7f3eb] p-5 flex items-start gap-3">
          <Heart className="h-5 w-5 text-[#4f6f5c] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#2c302e]">Final Reflection</h2>
            <p className="text-sm text-[#5e6661] leading-relaxed">
              {report.final_reflection}
            </p>
          </div>
        </section>
      </motion.div>
    </main>
  );
}
