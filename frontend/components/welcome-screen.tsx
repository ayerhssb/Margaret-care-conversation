"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { MargaretAvatar } from "./margaret-avatar";
import {
  clearAllSessionStorage,
  createNewSessionState,
  saveSessionToStorage,
} from "@/lib/session-storage";

const LEARNING_OBJECTIVES = [
  "Communicate with empathy.",
  "Understand concerns before responding.",
  "Ask permission rather than making assumptions.",
  "Respect refusal and personal boundaries.",
  "Maintain dignity and independence.",
];

export function WelcomeScreen() {
  const router = useRouter();

  const handleStart = () => {
    clearAllSessionStorage();
    const freshSession = createNewSessionState();
    saveSessionToStorage(freshSession);
    router.push("/conversation");
  };

  return (
    <main className="min-h-screen flex flex-col justify-center px-4 py-10 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mx-auto w-full max-w-3xl space-y-6"
      >
        {/* Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d6e2da] bg-[#e6eee9] px-3.5 py-1 text-xs font-medium text-[#2f4939]">
            <HeartHandshake className="h-3.5 w-3.5" />
            Person-Centred Care Training
          </div>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#2c302e]">
            Margaret – A Conversation in Care
          </h1>
          <p className="text-base sm:text-lg text-[#5e6661]">
            A person-centred care communication simulation.
          </p>
        </div>

        {/* Main Card */}
        <div className="rounded-2xl border border-[#e4ddd0] bg-white p-6 sm:p-8 shadow-xs space-y-6">
          {/* Margaret's Profile */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 rounded-xl bg-[#faf7f2] border border-[#e4ddd0] p-4 sm:p-5">
            <MargaretAvatar size="lg" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-[#2c302e]">Margaret, 82</h2>
                <span className="rounded-full bg-[#f2ebe0] px-2.5 py-0.5 text-xs font-medium text-[#5e6661]">
                  Fictional Resident Profile
                </span>
              </div>
              <p className="text-sm text-[#5e6661] leading-relaxed">
                Margaret lives in a residential care facility and experiences mild memory loss.
                Today, she is reluctant to take a shower. Your role is to speak with her
                respectfully, listen to her concerns, and support her dignity and choices.
              </p>
            </div>
          </div>

          {/* Learning Objectives */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[#5e6661] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#4f6f5c]" />
              Learning Objectives
            </h3>
            <ul className="grid gap-2.5 sm:grid-cols-2">
              {LEARNING_OBJECTIVES.map((obj, idx) => (
                <li
                  key={obj}
                  className="flex items-start gap-2.5 rounded-xl border border-[#efe9de] bg-[#fcfaf6] p-3 text-sm text-[#2c302e]"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#4f6f5c] shrink-0 mt-0.5" />
                  <span>
                    <span className="font-medium text-[#4f6f5c] mr-1">{idx + 1}.</span>
                    {obj}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* CTA */}
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#efe9de]">
            <p className="text-xs text-[#5e6661]">
              Supports browser voice input &amp; output, with full text fallback.
            </p>
            <button
              type="button"
              onClick={handleStart}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#4f6f5c] px-6 py-3 text-sm font-semibold text-white shadow-xs hover:bg-[#3d5748] transition-colors focus:outline-none focus:ring-2 focus:ring-[#4f6f5c]/40 cursor-pointer"
            >
              Start Conversation
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Disclaimer & Privacy Notice */}
        <div className="rounded-xl border border-[#e4ddd0] bg-[#f7f3eb] px-4 py-3 text-xs text-[#5e6661] space-y-1.5">
          <p className="flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-[#4f6f5c] shrink-0 mt-0.5" />
            <span>
              <strong>Educational Disclaimer:</strong> This is a fictional educational
              simulation. It does not replace professional training or clinical guidance.
            </span>
          </p>
          <p className="pl-6">
            <strong>Privacy Notice:</strong> Margaret and the scenario are fictional. Text
            messages may be sent to Groq when AI mode is active. Session state is held
            temporarily in this browser and backend memory, not in a persistent transcript
            database. Do not enter real or identifiable student, resident, or health data.
          </p>
        </div>
      </motion.div>
    </main>
  );
}
