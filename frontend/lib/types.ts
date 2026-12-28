export type EmotionType =
  | "comfortable"
  | "hesitant"
  | "worried"
  | "confused"
  | "upset"
  | "trusting";

export type SignalStatus = "observed" | "not_observed";

export interface ChatMessageItem {
  id: string;
  role: "student" | "margaret";
  content: string;
  timestamp: string;
  emotion?: EmotionType;
}

export interface InteractionSignals {
  empathy: SignalStatus;
  active_listening: SignalStatus;
  consent: SignalStatus;
  respectful_language: SignalStatus;
}

export interface SafetyStatus {
  distress_detected: boolean;
  pause_session: boolean;
  layer?: "deterministic" | "ai_classifier" | null;
  message?: string | null;
}

export interface TokenUsage {
  prompt_tokens?: number | null;
  candidates_tokens?: number | null;
  total_tokens?: number | null;
}

export interface ChatResponse {
  reply: string;
  emotion: EmotionType;
  memory_updates: string[];
  interaction_signals: InteractionSignals;
  safety: SafetyStatus;
  session_summary: string;
  fallback_mode: boolean;
  fallback_reason?: string | null;
  latency_ms: number;
  token_usage?: TokenUsage | null;
}

export interface FeedbackCategory {
  category: string;
  status: "demonstrated" | "developing" | "needs_attention" | "not_enough_evidence";
  observation: string;
  evidence: string;
  suggestion?: string | null;
}

export interface AlternativeResponseExample {
  original_student_statement: string;
  suggested_alternative: string;
  rationale: string;
}

export interface FeedbackReportResponse {
  overall_summary: string;
  categories: FeedbackCategory[];
  what_went_well: string[];
  what_could_be_improved: string[];
  try_saying_instead?: AlternativeResponseExample | null;
  final_reflection: string;
  fallback_mode: boolean;
  fallback_reason?: string | null;
  latency_ms: number;
}

export interface HealthResponse {
  status: string;
  groq_configured: boolean;
  model: string;
}

export interface SessionState {
  sessionId: string;
  messages: ChatMessageItem[];
  emotion: EmotionType;
  emotionsHistory: EmotionType[];
  sessionSummary: string;
  turns: number;
  lastLatencyMs: number | null;
  usedFallback: boolean;
  fallbackReason: string | null;
  lastTokenUsage: TokenUsage | null;
}
