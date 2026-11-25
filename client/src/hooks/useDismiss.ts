import { useCallback, useState } from "react";

// Remembers a dismissed card in this browser only. Storage can be blocked, so every access is wrapped.
export function useDismiss(key: string): [boolean, () => void] {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });

  const dismiss = useCallback(() => {
    setDismissed(true);
    try {
      localStorage.setItem(key, "1");
    } catch {
      /* ignore: card just comes back next visit */
    }
  }, [key]);

  return [dismissed, dismiss];
}
