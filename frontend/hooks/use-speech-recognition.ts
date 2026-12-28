"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

export type SpeechRecognitionStatus = "idle" | "listening" | "error" | "unsupported";

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function useSpeechRecognition(onFinalTranscript: (text: string) => void) {
  const isSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechRecognitionCtor()),
    () => false
  );
  const [rawStatus, setRawStatus] = useState<SpeechRecognitionStatus>("idle");
  const [interimTranscript, setInterimTranscript] = useState<string>("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup error
      }
    };
  }, []);

  const status: SpeechRecognitionStatus = isSupported ? rawStatus : "unsupported";

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    setInterimTranscript("");
    setRawStatus("idle");
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMessage(
        "Voice input is not supported in this browser. You can type your message below."
      );
      return;
    }

    setErrorMessage(null);
    setInterimTranscript("");

    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore
    }

    const recognition = new Ctor();
    recognition.lang = "en-GB";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setRawStatus("listening");
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      let interim = "";
      let finalText = "";
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const transcript = result[0]?.transcript || "";
        if (result.isFinal) {
          finalText += transcript;
        } else {
          interim += transcript;
        }
      }

      setInterimTranscript(interim.trim());

      if (finalText.trim()) {
        setInterimTranscript("");
        setRawStatus("idle");
        onFinalRef.current(finalText.trim());
      }
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      setInterimTranscript("");
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setRawStatus("error");
        setErrorMessage(
          "Microphone permission was denied. You can continue the conversation by typing."
        );
      } else if (event.error === "no-speech") {
        setRawStatus("idle");
        setErrorMessage("No speech was detected. Please try again or type your message.");
      } else if (event.error === "audio-capture") {
        setRawStatus("error");
        setErrorMessage("No microphone was found. Please type your message below.");
      } else if (event.error === "aborted") {
        setRawStatus("idle");
      } else {
        setRawStatus("error");
        setErrorMessage(
          `Voice recognition encountered an issue (${event.error}). You can type your message below.`
        );
      }
    };

    recognition.onend = () => {
      setInterimTranscript("");
      setRawStatus((prev) => (prev === "listening" ? "idle" : prev));
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setRawStatus("error");
      setErrorMessage("Could not start microphone. Please type your message below.");
    }
  }, []);

  return {
    isSupported,
    status,
    interimTranscript,
    errorMessage,
    startListening,
    stopListening,
    clearError: () => setErrorMessage(null),
  };
}
