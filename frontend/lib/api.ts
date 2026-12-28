import type {
  ChatMessageItem,
  ChatResponse,
  EmotionType,
  FeedbackReportResponse,
  HealthResponse,
} from "./types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "") || "http://localhost:8000";

export async function checkBackendHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/health`, {
    method: "GET",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Health check failed (${res.status})`);
  }
  return res.json();
}

export async function sendChatMessage(params: {
  sessionId: string;
  studentMessage: string;
  conversationHistory: ChatMessageItem[];
  sessionSummary?: string;
  resumeFromPause?: boolean;
  signal?: AbortSignal;
}): Promise<ChatResponse> {
  const res = await fetch(`${API_BASE_URL}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: params.signal,
    body: JSON.stringify({
      session_id: params.sessionId,
      student_message: params.studentMessage,
      conversation_history: params.conversationHistory.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      session_summary: params.sessionSummary || null,
      resume_from_pause: Boolean(params.resumeFromPause),
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || `Chat request failed (${res.status})`);
  }

  return res.json();
}

export async function generateFeedbackReport(params: {
  sessionId: string;
  transcript: ChatMessageItem[];
  sessionSummary?: string;
  emotionsHistory: EmotionType[];
}): Promise<FeedbackReportResponse> {
  const res = await fetch(`${API_BASE_URL}/api/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      session_id: params.sessionId,
      transcript: params.transcript.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      session_summary: params.sessionSummary || null,
      emotions_history: params.emotionsHistory,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(errText || `Feedback request failed (${res.status})`);
  }

  return res.json();
}

export async function resetBackendSession(sessionId: string): Promise<void> {
  await fetch(`${API_BASE_URL}/api/session/reset`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId }),
  }).catch(() => {
    // Best-effort cleanup
  });
}
