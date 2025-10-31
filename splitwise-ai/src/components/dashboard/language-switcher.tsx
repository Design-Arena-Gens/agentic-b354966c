"use client";

import { Globe2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useExpenseStore } from "@/lib/store";
import type { LanguageOption } from "@/lib/types";

const languages: LanguageOption[] = [
  { label: "English", value: "en" },
  { label: "Deutsch", value: "de" },
  { label: "Español", value: "es" },
  { label: "Français", value: "fr" },
  { label: "हिन्दी", value: "hi" },
  { label: "中文", value: "zh" },
  { label: "日本語", value: "ja" },
];

export function LanguageSwitcher() {
  const [language, setLanguage] = useExpenseStore((state) => [state.language, state.setLanguage]);

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-background/70 px-4 py-2 shadow-glass backdrop-blur-xl">
      <Globe2 className="h-4 w-4 text-primary" />
      <Select value={language} onValueChange={setLanguage}>
        <SelectTrigger className="h-9 w-[160px] border-none bg-transparent px-0 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {languages.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
