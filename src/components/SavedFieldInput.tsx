"use client";

import { useEffect, useRef, useState } from "react";
import { useSavedFields } from "@/hooks/useSavedFields";
import type { SavedFieldKey } from "@/lib/saved-fields";

interface SavedFieldInputProps {
  label: string;
  fieldKey: SavedFieldKey;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export function SavedFieldInput({
  label,
  fieldKey,
  value,
  onChange,
  className = "",
}: SavedFieldInputProps) {
  const { values, save } = useSavedFields(fieldKey);
  const [open, setOpen] = useState(false);
  const [savedHint, setSavedHint] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSave() {
    if (!value.trim()) return;
    save(value);
    setSavedHint(true);
    setTimeout(() => setSavedHint(false), 1500);
  }

  return (
    <div className={`flex flex-col gap-1 ${className}`} ref={containerRef}>
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-stretch">
        <input
          className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-base sm:text-sm outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-ring)]"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <div className="flex shrink-0 items-stretch gap-1 self-end sm:self-auto">
        {values.length > 0 && (
          <div className="relative">
            <button
              type="button"
              title="Valores salvos"
              onClick={() => setOpen((o) => !o)}
              className="flex h-10 sm:h-full items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 sm:px-2.5 text-slate-600 transition hover:border-[var(--primary)] hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </button>
            {open && (
              <ul className="absolute right-0 z-20 mt-1 max-h-48 w-56 overflow-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                {values.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      className="w-full truncate px-3 py-2 text-left text-sm text-slate-700 hover:bg-[var(--primary-light)]"
                      onClick={() => {
                        onChange(item);
                        setOpen(false);
                      }}
                    >
                      {item}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={handleSave}
          disabled={!value.trim()}
          className="h-10 sm:h-auto rounded-lg px-3 sm:px-2.5 text-xs font-medium text-slate-400 transition hover:text-[var(--primary)] disabled:opacity-40"
        >
          {savedHint ? "Salvo!" : "Salvar"}
        </button>
        </div>
      </div>
    </div>
  );
}
