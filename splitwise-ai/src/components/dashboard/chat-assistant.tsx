"use client";

import { useState, useRef } from "react";
import { Bot, Send, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { ChatMessage } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ChatAssistantProps {
  language: string;
  groupId: string | null;
}

export function ChatAssistant({ language, groupId }: ChatAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "assistant_welcome",
      role: "assistant",
      createdAt: new Date().toISOString(),
      content: "Hi! I’m Gemini, ready to analyze your shared expenses, balances, and trends.",
    },
  ]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const submitMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsGenerating(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          history: messages.slice(-4),
          language,
          groupId,
        }),
      });
      if (!response.ok) {
        throw new Error("Gemini chat failed");
      }
      const payload = await response.json();
      const assistantMessage: ChatMessage = {
        id: `assistant_${Date.now()}`,
        role: "assistant",
        createdAt: new Date().toISOString(),
        content: payload.reply ?? "I wasn't able to access Gemini right now, but your data remains safe.",
      };
      setMessages((prev) => [...prev, assistantMessage]);
      if (containerRef.current) {
        containerRef.current.scrollTop = containerRef.current.scrollHeight;
      }
    } catch (error) {
      console.error(error);
      toast.error("Assistant is offline", {
        description: "Check GEMINI_API_KEY configuration.",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-4 rounded-3xl border border-white/10 bg-background/70 p-5 shadow-glass backdrop-blur-xl">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-base font-semibold">Conversational Assistant</h3>
          <p className="text-sm text-muted-foreground">Ask about balances, settlements, or savings ideas.</p>
        </div>
        <Badge variant="glass">Gemini</Badge>
      </div>
      <div ref={containerRef} className="flex-1 space-y-3 overflow-y-auto rounded-2xl bg-black/20 p-4">
        {messages.map((message) => {
          const isAssistant = message.role === "assistant";
          return (
            <div
              key={message.id}
              className={`flex items-start gap-3 ${isAssistant ? "flex-row" : "flex-row-reverse"}`}
            >
              <div className={`mt-1 rounded-2xl p-2 ${isAssistant ? "bg-primary/20 text-primary" : "bg-secondary/30 text-secondary-foreground"}`}>
                {isAssistant ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
              </div>
              <div
                className={`max-w-[70%] rounded-2xl border border-white/10 px-4 py-3 text-sm leading-relaxed ${isAssistant ? "bg-background/90" : "bg-primary/10"}`}
              >
                <div className="text-xs uppercase tracking-wide text-muted-foreground">
                  {isAssistant ? "Gemini" : "You"} · {formatDate(message.createdAt)}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-foreground/90">{message.content}</p>
              </div>
            </div>
          );
        })}
      </div>
      <div className="space-y-3">
        <Textarea
          placeholder="E.g. Summarize how much Harper owes this month"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          rows={3}
        />
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Gemini adapts responses to {language} once configured.</p>
          <Button onClick={submitMessage} disabled={isGenerating}>
            <Send className="mr-2 h-4 w-4" />
            {isGenerating ? "Thinking" : "Send"}
          </Button>
        </div>
      </div>
    </div>
  );
}
