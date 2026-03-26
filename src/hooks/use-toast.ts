"use client";

import * as React from "react";

interface ToastOptions {
  id?: string;
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
  duration?: number;
}

interface Toast extends ToastOptions {
  id: string;
  open: boolean;
}

type ToastAction =
  | { type: "ADD"; toast: Toast }
  | { type: "REMOVE"; id: string };

let count = 0;
function genId() {
  return String(++count);
}

const toastTimeouts = new Map<string, ReturnType<typeof setTimeout>>();
const listeners: Array<(state: Toast[]) => void> = [];
let memoryState: Toast[] = [];

function dispatch(action: ToastAction) {
  if (action.type === "ADD") {
    memoryState = [action.toast, ...memoryState].slice(0, 3);
  } else {
    memoryState = memoryState.filter((t) => t.id !== action.id);
  }
  listeners.forEach((l) => l(memoryState));
}

export function toast(options: ToastOptions) {
  const id = options.id ?? genId();
  const duration = options.duration ?? 4000;

  dispatch({ type: "ADD", toast: { ...options, id, open: true } });

  if (toastTimeouts.has(id)) clearTimeout(toastTimeouts.get(id));
  toastTimeouts.set(
    id,
    setTimeout(() => {
      dispatch({ type: "REMOVE", id });
      toastTimeouts.delete(id);
    }, duration)
  );

  return id;
}

export function useToast() {
  const [state, setState] = React.useState<Toast[]>(memoryState);

  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const idx = listeners.indexOf(setState);
      if (idx > -1) listeners.splice(idx, 1);
    };
  }, []);

  return { toasts: state, toast };
}
