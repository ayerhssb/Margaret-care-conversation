import type { SessionState } from "./types";

const SESSION_KEY = "margaret_care_sim_session";
const FEEDBACK_INPUT_KEY = "margaret_care_sim_feedback_input";

const INITIAL_GREETINGS = [
  "Oh, hello dear. What is it? I don't think I need a shower right now.",
  "Hello there. Come in, come in... though if you're here about a shower, I really don't feel up to it just now.",
  "Oh, good morning, dear. What can I help you with? I'm quite comfortable sitting here, I don't need a shower today.",
];

export function createNewSessionState(): SessionState {
  const randomGreeting =
    INITIAL_GREETINGS[Math.floor(Math.random() * INITIAL_GREETINGS.length)];
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `session-${Date.now()}`;

  return {
    sessionId: id,
    messages: [
      {
        id: `msg-init-${Date.now()}`,
        role: "margaret",
        content: randomGreeting,
        timestamp: new Date().toISOString(),
        emotion: "hesitant",
      },
    ],
    emotion: "hesitant",
    emotionsHistory: ["hesitant"],
    sessionSummary: "",
    turns: 0,
    lastLatencyMs: null,
    usedFallback: false,
    fallbackReason: null,
    lastTokenUsage: null,
  };
}

export function saveSessionToStorage(state: SessionState): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(state));
}

export function loadSessionFromStorage(): SessionState | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionState;
  } catch {
    return null;
  }
}

export function saveFeedbackInput(state: SessionState): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(FEEDBACK_INPUT_KEY, JSON.stringify(state));
}

export function loadFeedbackInput(): SessionState | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(FEEDBACK_INPUT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionState;
  } catch {
    return null;
  }
}

export function clearAllSessionStorage(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(FEEDBACK_INPUT_KEY);
}
