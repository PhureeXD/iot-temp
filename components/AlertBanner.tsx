import React from "react";
import clsx from "clsx";

interface AlertBannerProps {
  type?: "warning" | "danger" | "info";
  title: string;
  message?: string;
}

const AlertIcons = {
  info: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4M12 8h.01" />
    </svg>
  ),
  warning: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4M12 17h.01" />
    </svg>
  ),
  danger: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <circle cx="12" cy="12" r="10" />
      <path d="m15 9-6 6M9 9l6 6" />
    </svg>
  ),
};

export function AlertBanner({
  type = "info",
  title,
  message,
}: AlertBannerProps) {
  const styles: Record<string, { bg: string; border: string; text: string; iconBg: string }> = {
    info: {
      bg: "bg-blue-50/90",
      border: "border-blue-200/60",
      text: "text-blue-900",
      iconBg: "bg-blue-100",
    },
    warning: {
      bg: "bg-amber-50/90",
      border: "border-amber-200/60",
      text: "text-amber-900",
      iconBg: "bg-amber-100",
    },
    danger: {
      bg: "bg-red-50/90",
      border: "border-red-200/60",
      text: "text-red-900",
      iconBg: "bg-red-100",
    },
  };

  const style = styles[type];
  const Icon = AlertIcons[type];

  return (
    <div
      className={clsx(
        "rounded-xl border backdrop-blur-md shadow-lg px-4 py-3 flex flex-col gap-1.5 animate-slide-in-right transition-all duration-300 hover:shadow-xl",
        style.bg,
        style.border,
        style.text
      )}
      role="status"
    >
      <div className="flex items-center gap-2.5">
        <div className={clsx("w-6 h-6 rounded-lg flex items-center justify-center", style.iconBg)}>
          <span className="text-current">{Icon}</span>
        </div>
        <span className="font-semibold text-sm tracking-wide">{title}</span>
      </div>
      {message && (
        <span className="text-xs leading-relaxed opacity-90 ml-9">{message}</span>
      )}
    </div>
  );
}
