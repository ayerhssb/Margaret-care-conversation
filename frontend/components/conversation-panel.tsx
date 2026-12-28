"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Info,
  Loader2,
  LogOut,
  Send,
  ShieldAlert,
} from "lucide-react";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useSpeechSynthesis } from "@/hooks/use-speech-synthesis";
import { resetBackendSession, sendChatMessage } from "@/lib/api";
import {
  createNewSessionState,
  loadSessionFromStorage,
  saveFeedbackInput,
  saveSessionToStorage,
} from "@/lib/session-storage";
import type { ChatMessageItem, SessionState } from "@/lib/types";
import { ChatMessage } from "./chat-message";
import { EmotionIndicator } from "./emotion-indicator";
import { MargaretAvatar } from "./margaret-avatar";
import { MicrophoneControl } from "./microphone-control";
import { SessionAnalytics } from "./session-analytics";
import { VoiceControls } from "./voice-controls";

export function ConversationPanel() {
  const router = useRouter();
  const [session, setSession] = useState<SessionState | null>(null);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [safetyPauseMessage, setSafetyPauseMessage] = useState<string | null>(null);
  const [pendingResumeConfirmation, setPendingResumeConfirmation] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const sessionEndedRef = useRef(false);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const hasSpokenInitialRef = useRef(false);

  const {
    isSupported: ttsSupported,
    isSpeaking,
    isMuted,
    speak,
    stop: stopSpeaking,
    toggleMute,
  } = useSpeechSynthesis();

  // Initialize session from sessionStorage or create new
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const existing = loadSessionFromStorage();
      if (existing) {
        setSession(existing);
      } else {
        const fresh = createNewSessionState();
        saveSessionToStorage(fresh);
        setSession(fresh);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [session?.messages, isLoading, safetyPauseMessage]);

  // Speak Margaret's initial greeting once TTS is ready
  useEffect(() => {
    if (
      session &&
      ttsSupported &&
      !hasSpokenInitialRef.current &&
      session.messages.length === 1 &&
      session.messages[0].role === "margaret"
    ) {
      hasSpokenInitialRef.current = true;
      speak(session.messages[0].content);
    }
  }, [session, ttsSupported, speak]);

  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text || !session || isLoading || safetyPauseMessage) return;

      setErrorBanner(null);
      stopSpeaking();

      const studentMsg: ChatMessageItem = {
        id: `msg-student-${Date.now()}`,
        role: "student",
        content: text,
        timestamp: new Date().toISOString(),
      };

      const historyBeforeTurn = session.messages;
      const updatedWithStudent: SessionState = {
        ...session,
        messages: [...session.messages, studentMsg],
      };
      setSession(updatedWithStudent);
      saveSessionToStorage(updatedWithStudent);
      setInputText("");
      setIsLoading(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await sendChatMessage({
          sessionId: session.sessionId,
          studentMessage: text,
          conversationHistory: historyBeforeTurn,
          sessionSummary: session.sessionSummary,
          resumeFromPause: pendingResumeConfirmation,
          signal: controller.signal,
        });

        if (sessionEndedRef.current) return;
        setPendingResumeConfirmation(false);

        if (res.safety.distress_detected && res.safety.pause_session) {
          stopSpeaking();
          setSafetyPauseMessage(
            res.safety.message ||
              "Let's pause the simulation here. Please speak with your trainer or supervisor before continuing."
          );
          return;
        }

        const margaretMsg: ChatMessageItem = {
          id: `msg-margaret-${Date.now()}`,
          role: "margaret",
          content: res.reply,
          timestamp: new Date().toISOString(),
          emotion: res.emotion,
        };

        const nextSession: SessionState = {
          ...updatedWithStudent,
          messages: [...updatedWithStudent.messages, margaretMsg],
          emotion: res.emotion,
          emotionsHistory: [...updatedWithStudent.emotionsHistory, res.emotion],
          sessionSummary: res.session_summary,
          turns: updatedWithStudent.turns + 1,
          lastLatencyMs: res.latency_ms,
          usedFallback: updatedWithStudent.usedFallback || res.fallback_mode,
          fallbackReason: res.fallback_reason || updatedWithStudent.fallbackReason,
          lastTokenUsage: res.token_usage ?? null,
        };

        setSession(nextSession);
        saveSessionToStorage(nextSession);
        speak(res.reply);
      } catch (err) {
        if ((err as Error)?.name === "AbortError" || sessionEndedRef.current) {
          return;
        }
        setErrorBanner(
          "Could not reach the backend server. Please check that the FastAPI server is running on port 8000 and try again."
        );
      } finally {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    },
    [
      session,
      isLoading,
      safetyPauseMessage,
      pendingResumeConfirmation,
      stopSpeaking,
      speak,
    ]
  );

  const {
    isSupported: sttSupported,
    status: sttStatus,
    interimTranscript,
    errorMessage: sttError,
    startListening,
    stopListening,
    clearError: clearSttError,
  } = useSpeechRecognition((finalTranscript) => {
    void handleSendMessage(finalTranscript);
  });

  const handleEndConversation = useCallback(() => {
    sessionEndedRef.current = true;
    abortControllerRef.current?.abort();
    stopSpeaking();
    stopListening();
    if (session) {
      saveFeedbackInput(session);
    }
    router.push("/feedback");
  }, [session, stopSpeaking, stopListening, router]);

  const handleResumeWithTrainerGuidance = () => {
    setSafetyPauseMessage(null);
    setPendingResumeConfirmation(true);
  };

  const handleEndFromSafety = async () => {
    sessionEndedRef.current = true;
    abortControllerRef.current?.abort();
    stopSpeaking();
    stopListening();
    if (session) {
      saveFeedbackInput(session);
      await resetBackendSession(session.sessionId);
    }
    router.push("/feedback");
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#5e6661]">
        Loading conversation...
      </div>
    );
  }

  const lastMargaretMessage = [...session.messages]
    .reverse()
    .find((m) => m.role === "margaret");

  return (
    <main className="min-h-screen flex flex-col max-w-4xl mx-auto px-3 py-4 sm:px-6 sm:py-6 gap-3">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4ddd0] bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-3">
          <MargaretAvatar isSpeaking={isSpeaking} size="md" />
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-base sm:text-lg font-semibold text-[#2c302e]">
                Margaret, 82
              </h1>
              <EmotionIndicator emotion={session.emotion} />
            </div>
            <p className="text-xs text-[#5e6661]">
              {isSpeaking
                ? "Margaret is speaking..."
                : isLoading
                  ? "Margaret is thinking..."
                  : sttStatus === "listening"
                    ? "Listening to you..."
                    : "Care facility resident • Mild memory loss"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <VoiceControls
            isSupported={ttsSupported}
            isSpeaking={isSpeaking}
            isMuted={isMuted}
            hasLastMessage={Boolean(lastMargaretMessage)}
            onToggleMute={toggleMute}
            onStop={stopSpeaking}
            onReplayLast={() => {
              if (lastMargaretMessage) speak(lastMargaretMessage.content, true);
            }}
          />

          <button
            type="button"
            onClick={handleEndConversation}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2c302e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1f2220] transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            End Conversation
          </button>
        </div>
      </header>

      {/* Fallback Mode Notice */}
      {session.usedFallback && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <span className="font-semibold">Scripted Fallback Mode Active:</span>{" "}
            Groq API is currently unavailable ({session.fallbackReason || "unconfigured"}).
            You can continue testing the interface with scripted contextual responses.
          </div>
        </div>
      )}

      {/* Safety / Distress Pause Banner */}
      {safetyPauseMessage && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-rose-300 bg-rose-50 p-5 shadow-xs space-y-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-rose-700 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <h2 className="text-sm font-semibold text-rose-900">
                Simulation Paused — Trainer Support Recommended
              </h2>
              <p className="text-sm text-rose-800 leading-relaxed">
                {safetyPauseMessage}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pl-9">
            <button
              type="button"
              onClick={handleResumeWithTrainerGuidance}
              className="rounded-xl bg-[#4f6f5c] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3d5748] transition-colors cursor-pointer"
            >
              Resume with Trainer Guidance
            </button>
            <button
              type="button"
              onClick={handleEndFromSafety}
              className="rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-900 hover:bg-rose-100 transition-colors cursor-pointer"
            >
              End Session
            </button>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {(errorBanner || sttError) && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
            <span>{errorBanner || sttError}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setErrorBanner(null);
              clearSttError();
            }}
            className="text-amber-800 underline hover:no-underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Transcript Area */}
      <section
        aria-label="Conversation transcript"
        className="flex-1 min-h-[260px] sm:min-h-[360px] max-h-[60vh] overflow-y-auto rounded-2xl border border-[#e4ddd0] bg-[#fcfaf6] p-4 sm:p-5 space-y-4 shadow-xs"
      >
        {session.messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            speechSupported={ttsSupported}
            onReplay={(text) => speak(text, true)}
          />
        ))}

        {isLoading && (
          <div className="flex items-center gap-3">
            <MargaretAvatar size="sm" />
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[#e4ddd0] bg-white px-4 py-2.5 text-xs text-[#5e6661]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4f6f5c]" />
              Margaret is responding...
            </div>
          </div>
        )}

        <div ref={transcriptEndRef} />
      </section>

      {/* Interim Speech Preview */}
      {interimTranscript && (
        <div className="rounded-xl border border-[#d6e2da] bg-[#e6eee9]/60 px-3.5 py-2 text-xs text-[#2f4939]">
          <span className="font-semibold">Hearing:</span> {interimTranscript}
        </div>
      )}

      {/* Input Controls */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSendMessage(inputText);
        }}
        className="flex items-center gap-2 rounded-2xl border border-[#e4ddd0] bg-white p-2.5 shadow-xs"
      >
        <MicrophoneControl
          status={sttStatus}
          isProcessing={isLoading}
          isMargaretSpeaking={isSpeaking}
          isDisabled={Boolean(safetyPauseMessage)}
          onStart={startListening}
          onStop={stopListening}
        />

        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isLoading || Boolean(safetyPauseMessage)}
          placeholder={
            safetyPauseMessage
              ? "Simulation paused — choose an option above"
              : sttSupported
                ? "Speak or type your response to Margaret..."
                : "Type your response to Margaret..."
          }
          className="flex-1 bg-transparent px-2 py-2 text-sm text-[#2c302e] placeholder:text-[#8c948f] focus:outline-none disabled:opacity-50"
        />

        <button
          type="submit"
          disabled={!inputText.trim() || isLoading || Boolean(safetyPauseMessage)}
          className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#4f6f5c] px-4 text-sm font-medium text-white hover:bg-[#3d5748] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>

      {/* Secondary Technical Analytics */}
      <SessionAnalytics
        turns={session.turns}
        lastLatencyMs={session.lastLatencyMs}
        usedFallback={session.usedFallback}
        voiceInputSupported={sttSupported}
        voiceOutputSupported={ttsSupported}
        lastTokenUsage={session.lastTokenUsage}
      />
    </main>
  );
}
