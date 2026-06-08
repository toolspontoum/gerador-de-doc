"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getSavedValues,
  saveFieldValue,
  type SavedFieldKey,
} from "@/lib/saved-fields";

export function useSavedFields(key: SavedFieldKey) {
  const [values, setValues] = useState<string[]>([]);

  useEffect(() => {
    setValues(getSavedValues(key));
  }, [key]);

  const save = useCallback(
    (value: string) => {
      const next = saveFieldValue(key, value);
      setValues(next);
      return next;
    },
    [key],
  );

  const refresh = useCallback(() => {
    setValues(getSavedValues(key));
  }, [key]);

  return { values, save, refresh };
}
