"use client";
import React from "react";
import { AlertBanner } from "./AlertBanner";

interface Toast {
  id: string;
  title: string;
  type: "info" | "warning" | "danger";
  message?: string;
}

interface ToastsProps {
  items: Toast[];
}

export function Toasts({ items }: ToastsProps) {
  if (!items.length) return null;
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col-reverse gap-3 w-80 max-w-[calc(100vw-2rem)] pointer-events-none">
      {items.map((t, index) => (
        <div
          key={t.id}
          className="pointer-events-auto animate-slide-in-right"
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          <AlertBanner type={t.type} title={t.title} message={t.message} />
        </div>
      ))}
    </div>
  );
}
