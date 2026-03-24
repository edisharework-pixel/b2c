"use client";

import { createContext, useContext, useCallback } from "react";

export type ToastType = "success" | "error" | "warning" | "info";

export interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

export interface ToastContextValue {
  toasts: Toast[];
  addToast: (type: ToastType, message: string) => void;
  removeToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }

  const toast = useCallback(
    (type: ToastType, message: string) => {
      context.addToast(type, message);
    },
    [context]
  );

  return {
    toast,
    success: (message: string) => toast("success", message),
    error: (message: string) => toast("error", message),
    warning: (message: string) => toast("warning", message),
    info: (message: string) => toast("info", message),
  };
}
