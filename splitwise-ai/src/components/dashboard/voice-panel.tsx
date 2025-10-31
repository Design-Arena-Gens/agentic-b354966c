"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioLines, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useExpenseStore } from "@/lib/store";
import type { Expense } from "@/lib/types";

interface RecognitionResultItem {
  transcript: string;
}

interface RecognitionResult {
  0: RecognitionResultItem;
}

interface RecognitionEvent {
  results: RecognitionResult[];
}

interface RecognitionError {
  error: string;
}

interface RecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionError) => void) | null;
  onend: (() => void) | null;
}

type RecognitionConstructor = new () => RecognitionInstance;

type SpeechWindow = typeof window & {
  SpeechRecognition?: RecognitionConstructor;
  webkitSpeechRecognition?: RecognitionConstructor;
};

const SpeechRecognition: RecognitionConstructor | undefined =
  typeof window !== "undefined"
    ? ((window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition)
    : undefined;

export function VoicePanel() {
  const addExpense = useExpenseStore((state) => state.addExpense);
  const selectedGroupId = useExpenseStore((state) => state.selectedGroupId);
  const currentUser = useExpenseStore((state) => state.currentUser);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState<string | null>(null);
  const recognitionRef = useRef<RecognitionInstance | null>(null);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  }, []);

  useEffect(() => {
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onresult = async (event: RecognitionEvent) => {
      const value = event.results[0][0].transcript;
      setTranscript(value);
      toast.message("Voice captured", { description: value });
      try {
        const response = await fetch("/api/ai/voice", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcript: value, groupId: selectedGroupId, currentUserId: currentUser.id }),
        });
        if (!response.ok) throw new Error("AI voice parsing failed");
        const payload = (await response.json()) as
          | { action: "add_expense"; expense: Expense }
          | { action: "insight"; reply?: string }
          | { action: "none"; reply?: string }
          | undefined;
        if (payload?.action === "add_expense" && payload.expense) {
          const created = addExpense({
            groupId: payload.expense.groupId,
            title: payload.expense.title,
            description: payload.expense.description,
            category: payload.expense.category,
            amount: payload.expense.amount,
            currency: payload.expense.currency,
            paidBy: payload.expense.paidBy,
            splitMethod: payload.expense.splitMethod,
            shares: payload.expense.shares,
            receipts: payload.expense.receipts,
            createdAt: payload.expense.createdAt,
          });
          toast.success("Expense drafted from voice", {
            description: `${created.title} for ${created.amount} ${created.currency}`,
          });
        } else if (payload && payload.action !== "add_expense" && payload.reply) {
          toast.message("Gemini", { description: payload.reply });
        }
      } catch (error) {
        console.error(error);
        toast.error("Voice intent unavailable", {
          description: "Gemini Voice requires GEMINI_API_KEY.",
        });
      }
    };

    recognition.onerror = (event) => {
      console.error(event);
      toast.error("Voice error", { description: event.error });
      stopRecording();
    };

    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;

    return () => {
      recognition.stop();
      recognitionRef.current = null;
    };
  }, [addExpense, currentUser.id, selectedGroupId, stopRecording]);

  const startRecording = () => {
    if (!SpeechRecognition) {
      toast.error("Voice not supported", {
        description: "Your browser lacks Web Speech API",
      });
      return;
    }
    try {
      recognitionRef.current?.start();
      setTranscript(null);
      setIsRecording(true);
      toast.message("Listening", { description: "Describe your expense or question" });
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-background/70 p-5 shadow-glass backdrop-blur-xl">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-semibold">Voice Shortcuts</h3>
          <p className="text-sm text-muted-foreground">
            Use natural language to capture expenses or ask Gemini anything.
          </p>
        </div>
        <Badge variant="glass">Web Speech API</Badge>
      </div>
      <div className="mt-4 flex items-center gap-4">
        <Button
          variant={isRecording ? "destructive" : "glass"}
          size="lg"
          className="gap-2"
          onClick={isRecording ? stopRecording : startRecording}
        >
          {isRecording ? <Square className="h-4 w-4" /> : <AudioLines className="h-4 w-4" />}
          {isRecording ? "Stop" : "Start"}
        </Button>
        <div className="text-sm text-muted-foreground">
          <p>Say things like “Split dinner $120 between us three equally”.</p>
          <p className="text-xs opacity-70">Logged in as {currentUser.name}</p>
        </div>
      </div>
      {transcript && (
        <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4 text-sm text-muted-foreground">
          <p className="font-medium text-foreground/90">Latest transcript</p>
          <p className="mt-1">{transcript}</p>
        </div>
      )}
    </div>
  );
}
