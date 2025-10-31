"use client";

import * as React from "react";
import { ThemeProvider as NextThemeProvider } from "next-themes";

export function ThemeProvider({
  children,
  defaultTheme = "dark",
  attribute = "class",
}: React.PropsWithChildren<{
  defaultTheme?: string;
  attribute?: "class" | "data-theme";
}>) {
  return (
    <NextThemeProvider
      attribute={attribute}
      defaultTheme={defaultTheme}
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemeProvider>
  );
}
