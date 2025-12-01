import React from "react";
import clsx from "clsx";

export interface SensorIconProps {
  name: string;
  value: string | number;
  unit?: string;
  status?: "normal" | "alert";
  description?: string;
  icon: React.ReactNode;
}

export function SensorIcon({
  name,
  value,
  unit,
  status = "normal",
  description,
  icon,
  circular = false,
}: SensorIconProps & { circular?: boolean }) {
  const isAlert = status === "alert";
  
  if (circular) {
    return (
      <div 
        className="group flex flex-col items-center gap-3 select-none animate-fade-in"
        title={description || name}
      >
        <div
          className={clsx(
            "relative flex flex-col items-center justify-center w-28 h-28 rounded-full border-3 transition-all duration-300 shadow-xl hover:shadow-2xl hover:scale-105 backdrop-blur-sm",
            isAlert
              ? "border-red-400 bg-gradient-to-br from-red-50 to-red-100/80 shadow-red-200/60 ring-2 ring-red-300/50"
              : "border-emerald-300 bg-gradient-to-br from-white to-emerald-50/80 shadow-emerald-200/40 group-hover:border-emerald-400 group-hover:ring-2 group-hover:ring-emerald-300/50"
          )}
          aria-label={name}
        >
          <div
            className={clsx(
              "w-9 h-9 mb-1 transition-colors duration-300",
              isAlert ? "text-red-500" : "text-emerald-500 group-hover:text-emerald-600"
            )}
          >
            {icon}
          </div>
          <span
            className={clsx(
              "text-[11px] font-semibold uppercase tracking-wide",
              isAlert ? "text-red-600" : "text-slate-500"
            )}
          >
            {name}
          </span>
          <span
            className={clsx(
              "text-lg font-bold leading-tight",
              isAlert ? "text-red-600" : "text-slate-800"
            )}
          >
            {typeof value === "number" ? value : value}
            {unit && (
              <span className="ml-0.5 text-xs font-medium text-slate-400">{unit}</span>
            )}
          </span>
          {isAlert && (
            <div className="absolute top-1 right-1 w-3.5 h-3.5 bg-red-500 rounded-full animate-pulse shadow-lg shadow-red-400/50" />
          )}
        </div>
      </div>
    );
  }
  
  return (
    <div className="group flex flex-col items-center gap-3 select-none p-6 rounded-2xl border border-slate-200/60 bg-white/80 backdrop-blur-sm shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1 animate-fade-in">
      <div
        className={clsx(
          "relative flex items-center justify-center w-20 h-20 rounded-2xl border-2 transition-all duration-300",
          isAlert
            ? "border-red-300 bg-red-50/50 shadow-md shadow-red-200/50 ring-2 ring-red-200/50"
            : "border-emerald-200 bg-emerald-50/30 shadow-md shadow-emerald-200/30 group-hover:border-emerald-300 group-hover:shadow-lg group-hover:shadow-emerald-200/40"
        )}
        aria-label={name}
        title={description || name}
      >
        <div
          className={clsx(
            "w-10 h-10 transition-colors duration-300",
            isAlert ? "text-red-600" : "text-emerald-600 group-hover:text-emerald-700"
          )}
        >
          {icon}
        </div>
        {isAlert && (
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse-subtle" />
        )}
      </div>
      <div className="flex flex-col items-center text-center">
        <span
          className={clsx(
            "text-sm font-semibold mb-1",
            isAlert ? "text-red-700" : "text-slate-800"
          )}
        >
          {name}
        </span>
        <span
          className={clsx(
            "text-lg font-bold",
            isAlert ? "text-red-600" : "text-slate-900"
          )}
        >
          {typeof value === "number" ? value : value}
          {unit && (
            <span className="ml-1 text-sm font-normal text-slate-500">{unit}</span>
          )}
        </span>
        {description && (
          <span className="text-xs text-slate-500 mt-1">{description}</span>
        )}
      </div>
    </div>
  );
}

// Simple inline SVG icon helpers (to avoid extra dependencies)
export const Icons = {
  touch: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-full h-full"
    >
      <path d="M18 11.5V7.8a2.8 2.8 0 0 0-5.6 0v3.7" />
      <path d="M12.4 11.5V6.2a2.2 2.2 0 0 0-4.4 0v7.1" />
      <path d="M8 13.3V9.5a2 2 0 0 0-4 0v5.9c0 3.1 1.9 4.6 4.9 4.6h4.6c4 0 6.5-1.6 6.5-5.7v-2.8a2.1 2.1 0 0 0-4.2 0" />
    </svg>
  ),
  light: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-full h-full"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.1 6.1-1.4-1.4M8.3 9.3 6.9 7.9m0 8.2 1.4-1.4m8.2-8.2-1.4 1.4" />
    </svg>
  ),
  ultrasonic: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-full h-full"
    >
      <path d="M5 12c0-3.9 3.1-7 7-7m0 14c-3.9 0-7-3.1-7-7" />
      <path d="M9 12c0-1.7 1.3-3 3-3m0 6c-1.7 0-3-1.3-3-3" />
      <path d="M13 5c3.9 0 7 3.1 7 7s-3.1 7-7 7" />
    </svg>
  ),
  smoke: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-full h-full"
    >
      <path d="M4 16h14a3 3 0 0 0 0-6h-1.3" />
      <path d="M9 10S8 8 9 6s0-4-2-4" />
      <path d="M13 10s-1-2 0-4 0-4-2-4" />
      <path d="M5 20h10a3 3 0 0 0 0-6h-1" />
    </svg>
  ),
  temperature: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-full h-full"
    >
      <path d="M12 2a2 2 0 0 0-2 2v9.1a4 4 0 1 0 4 0V4a2 2 0 0 0-2-2Z" />
      <path d="M10 10h4" />
    </svg>
  ),
  trash: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-full h-full"
    >
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14Z" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  ),
  motion: (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-full h-full"
    >
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 9a3 3 0 0 1 3 3" />
    </svg>
  ),
};
