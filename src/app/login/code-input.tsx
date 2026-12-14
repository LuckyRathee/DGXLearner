"use client";

import { useEffect, useRef, useState } from "react";

const LENGTH = 6;

/** Six boxes for an emailed code. Paste fills them all; the last digit submits. */
export function CodeInput({ onComplete, disabled, resetKey }: { onComplete: (code: string) => void; disabled?: boolean; resetKey?: number }) {
  const [digits, setDigits] = useState<string[]>(Array(LENGTH).fill(""));
  const [seenKey, setSeenKey] = useState(resetKey);
  const boxes = useRef<Array<HTMLInputElement | null>>([]);

  if (resetKey !== seenKey) {
    setSeenKey(resetKey);
    setDigits(Array(LENGTH).fill(""));
  }

  useEffect(() => {
    boxes.current[0]?.focus();
  }, [resetKey]);

  function commit(next: string[]) {
    setDigits(next);
    if (next.every(Boolean)) onComplete(next.join(""));
  }

  function fill(text: string, from = 0) {
    const chars = text.replace(/\D/g, "").slice(0, LENGTH - from).split("");
    if (!chars.length) return;
    const next = [...digits];
    chars.forEach((c, k) => (next[from + k] = c));
    boxes.current[Math.min(from + chars.length, LENGTH - 1)]?.focus();
    commit(next);
  }

  function setDigit(i: number, value: string) {
    const clean = value.replace(/\D/g, "");
    if (clean.length > 1) return fill(clean, i);
    const next = [...digits];
    next[i] = clean;
    if (clean && i < LENGTH - 1) boxes.current[i + 1]?.focus();
    commit(next);
  }

  return (
    <div
      className="flex gap-1.5 sm:gap-2"
      onPaste={(e) => {
        e.preventDefault();
        fill(e.clipboardData.getData("text"));
      }}
    >
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            boxes.current[i] = el;
          }}
          aria-label={`Digit ${i + 1} of 6`}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={LENGTH}
          value={d}
          disabled={disabled}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
          }}
          className="h-14 max-w-[52px] min-w-0 flex-1 rounded-[6px] border border-line-strong bg-surface text-center font-mono text-[24px] font-medium focus-visible:border-accent disabled:opacity-60 sm:h-[60px]"
        />
      ))}
    </div>
  );
}
