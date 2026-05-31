import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Languages } from "lucide-react";
import { setAppLang, type AppLang } from "@/i18n";
import { cn } from "@/lib/utils";

/**
 * Compact EN | ಕನ್ನಡ language switch.
 * Stores choice in localStorage so it persists across reloads and both portals.
 */
export function LanguageToggle({ className }: { className?: string }) {
  const { i18n } = useTranslation();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const current = (mounted ? (i18n.language as AppLang) : "en") || "en";
  const next: AppLang = current === "kn" ? "en" : "kn";

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => setAppLang(next)}
      title={current === "kn" ? "Switch to English" : "ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಿ"}
      className={cn(
        "h-8 gap-1.5 rounded-xl px-2 text-[11px] font-semibold",
        className,
      )}
      suppressHydrationWarning
    >
      <Languages className="h-3.5 w-3.5" />
      <span suppressHydrationWarning>{current === "kn" ? "ಕನ್ನಡ" : "EN"}</span>
    </Button>
  );
}
