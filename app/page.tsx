"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { subscribeSensors, SensorsData, usingMockData } from "../lib/sensors";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Area,
  AreaChart,
} from "recharts";

const SMOKE_ALERT_SOUND = "/sounds/alert2.mp3";

// Thresholds
const luxThreshold = 400;
const trashLevelThreshold = 25;
const smokeThreshold = 150;
const temperatureThreshold = 35;

// Sensor Card Component
function SensorCard({
  title,
  value,
  unit,
  icon,
  color,
  isAlert,
  subtitle,
}: {
  title: string;
  value: string | number;
  unit?: string;
  icon: React.ReactNode;
  color: string;
  isAlert?: boolean;
  subtitle?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden rounded-2xl p-5 transition-all duration-300 hover:scale-[1.02] ${
        isAlert
          ? "bg-gradient-to-br from-red-500/10 to-red-600/5 border border-red-500/30"
          : "bg-white/5 border border-white/10 hover:border-white/20"
      }`}
    >
      {isAlert && (
        <div className="absolute top-3 right-3 w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
      )}
      <div className="flex items-start justify-between">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            isAlert ? "bg-red-500/20" : `bg-gradient-to-br ${color}`
          }`}
        >
          <span className={`w-6 h-6 ${isAlert ? "text-red-400" : "text-white"}`}>
            {icon}
          </span>
        </div>
      </div>
      <div className="mt-4">
        <p className="text-sm text-slate-400 font-medium">{title}</p>
        <div className="flex items-baseline gap-1 mt-1">
          <span className={`text-3xl font-bold ${isAlert ? "text-red-400" : "text-white"}`}>
            {value}
          </span>
          {unit && <span className="text-lg text-slate-500">{unit}</span>}
        </div>
        {subtitle && (
          <p className={`text-xs mt-1 ${isAlert ? "text-red-400/80" : "text-slate-500"}`}>
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}

// Status Indicator
function StatusBadge({ active, label }: { active: boolean; label: string }) {
  return (
    <div
      className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium ${
        active
          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
          : "bg-slate-700/50 text-slate-400 border border-slate-600/30"
      }`}
    >
      <div
        className={`w-1.5 h-1.5 rounded-full ${
          active ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
        }`}
      />
      {label}
    </div>
  );
}

// Icons
const SensorIcons = {
  temperature: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z" />
    </svg>
  ),
  smoke: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 16c0-4 4-6 4-10 0 4 4 6 4 10" />
      <path d="M12 22c4.418 0 8-2 8-6 0-4-4-6-4-10 0 4-4 6-4 10" />
    </svg>
  ),
  trash: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14Z" />
    </svg>
  ),
  light: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2m10-10h-2M4 12H2m15.66 5.66-1.41-1.41M8.34 8.34 6.93 6.93m0 10.14 1.41-1.41m9.9-9.9-1.41 1.41" />
    </svg>
  ),
  motion: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  ),
};

export default function DashboardPage() {
  const [sensors, setSensors] = useState<SensorsData | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [selectedMetric, setSelectedMetric] = useState<string>("esp32_temperature");
  const [isConnected, setIsConnected] = useState(false);
  const smokeAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Load initial history
    const loadHistory = async () => {
      try {
        const res = await fetch("/api/sensors/history?limit=300");
        const data = await res.json();
        setHistory(data);
      } catch (error) {
        console.error("Error loading history:", error);
      }
    };

    loadHistory();

    // Refresh history every 5 seconds to get latest data
    const historyInterval = setInterval(() => {
      loadHistory();
    }, 5000);

    const unsub = subscribeSensors((data) => {
      setSensors(data);
      setIsConnected(true);
    });

    return () => {
      unsub();
      clearInterval(historyInterval);
    };
  }, []);

  useEffect(() => {
    if (sensors?.esp32_mq2 && sensors.esp32_mq2 > smokeThreshold && smokeAudioRef.current) {
      smokeAudioRef.current.currentTime = 0;
      smokeAudioRef.current.play().catch(() => {});
    }
  }, [sensors]);

  const latest = sensors;
  const isDark = latest?.raspi_lux !== undefined && latest.raspi_lux < luxThreshold;
  const trashFull = latest?.esp32_trash_level !== undefined && latest.esp32_trash_level < trashLevelThreshold;
  const motionDetected = latest?.raspi_pir === 1;
  const highSmoke = latest?.esp32_mq2 !== undefined && latest.esp32_mq2 > smokeThreshold;
  const highTemp = latest?.esp32_temperature !== undefined && latest.esp32_temperature > temperatureThreshold;

  const chartData = useMemo(() => {
    return history.map((h) => ({
      time: new Date(h.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      value: h[selectedMetric],
      timestamp: h.timestamp,
    }));
  }, [history, selectedMetric]);

  const metricConfig: Record<string, { label: string; color: string; gradient: string }> = {
    esp32_temperature: { label: "Temperature", color: "#f97316", gradient: "from-orange-500 to-red-500" },
    esp32_mq2: { label: "Smoke Level", color: "#6366f1", gradient: "from-indigo-500 to-purple-500" },
    esp32_trash_level: { label: "Trash Level", color: "#06b6d4", gradient: "from-cyan-500 to-blue-500" },
    raspi_lux: { label: "Light Intensity", color: "#eab308", gradient: "from-yellow-500 to-orange-500" },
    raspi_pir: { label: "Motion", color: "#22c55e", gradient: "from-green-500 to-emerald-500" },
  };

  const currentConfig = metricConfig[selectedMetric];

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Background Effects */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-transparent to-transparent" />
      
      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <header className="border-b border-white/5 backdrop-blur-xl bg-slate-950/50">
          <div className="max-w-7xl mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <span className="text-2xl">🗑️</span>
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white">Smart Trash Bin</h1>
                  <p className="text-sm text-slate-400">Real-time IoT Monitoring</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge active={isConnected} label={isConnected ? "Connected" : "Disconnected"} />
                {usingMockData && (
                  <span className="px-3 py-1.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-medium border border-amber-500/30">
                    Mock Data
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-7xl mx-auto px-6 py-8">
          {/* Sensor Cards Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
            <SensorCard
              title="Temperature"
              value={latest?.esp32_temperature?.toFixed(1) ?? "--"}
              unit="°C"
              icon={SensorIcons.temperature}
              color="from-orange-500/20 to-red-500/20"
              isAlert={highTemp}
              subtitle={highTemp ? "Above threshold" : "Normal"}
            />
            <SensorCard
              title="Smoke Level"
              value={latest?.esp32_mq2?.toFixed(0) ?? "--"}
              unit="ppm"
              icon={SensorIcons.smoke}
              color="from-indigo-500/20 to-purple-500/20"
              isAlert={highSmoke}
              subtitle={highSmoke ? "Danger!" : "Safe"}
            />
            <SensorCard
              title="Trash Level"
              value={latest?.esp32_trash_level?.toFixed(0) ?? "--"}
              unit="cm"
              icon={SensorIcons.trash}
              color="from-cyan-500/20 to-blue-500/20"
              isAlert={trashFull}
              subtitle={trashFull ? "Bin is full" : "Space available"}
            />
            <SensorCard
              title="Light"
              value={latest?.raspi_lux?.toFixed(0) ?? "--"}
              unit="lx"
              icon={SensorIcons.light}
              color="from-yellow-500/20 to-orange-500/20"
              isAlert={isDark}
              subtitle={isDark ? "Hand detected" : "Normal light"}
            />
            <SensorCard
              title="Motion"
              value={latest?.raspi_pir === 1 ? "Detected" : "None"}
              icon={SensorIcons.motion}
              color="from-green-500/20 to-emerald-500/20"
              isAlert={motionDetected}
              subtitle={motionDetected ? "Movement nearby" : "No activity"}
            />
          </div>

          {/* Chart Section */}
          <div className="grid lg:grid-cols-4 gap-6">
            {/* Main Chart */}
            <div className="lg:col-span-3 rounded-2xl bg-white/5 border border-white/10 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-white">Historical Data</h2>
                  <p className="text-sm text-slate-400">{history.length} data points</p>
                </div>
                <div className="flex gap-2">
                  {Object.entries(metricConfig).map(([key, config]) => (
                    <button
                      key={key}
                      onClick={() => setSelectedMetric(key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                        selectedMetric === key
                          ? `bg-gradient-to-r ${config.gradient} text-white shadow-lg`
                          : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      {config.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  {selectedMetric === "raspi_pir" ? (
                    <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis
                        dataKey="time"
                        tick={{ fill: "#64748b", fontSize: 11 }}
                        axisLine={{ stroke: "#334155" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#64748b", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        domain={[0, 1]}
                        ticks={[0, 1]}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1e293b",
                          border: "1px solid #334155",
                          borderRadius: "12px",
                          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
                        }}
                        labelStyle={{ color: "#94a3b8" }}
                        formatter={(value: number) => [value === 1 ? "Motion Detected" : "No Motion", ""]}
                      />
                      <Bar dataKey="value" fill={currentConfig.color} radius={[6, 6, 0, 0]} />
                    </BarChart>
                  ) : (
                    <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={currentConfig.color} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={currentConfig.color} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                      <XAxis
                        dataKey="time"
                        tick={{ fill: "#64748b", fontSize: 11 }}
                        axisLine={{ stroke: "#334155" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#64748b", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1e293b",
                          border: "1px solid #334155",
                          borderRadius: "12px",
                          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.5)",
                        }}
                        labelStyle={{ color: "#94a3b8" }}
                        formatter={(value: number) => [value?.toFixed(2), currentConfig.label]}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke={currentConfig.color}
                        strokeWidth={2}
                        fill="url(#colorGradient)"
                      />
                    </AreaChart>
                  )}
                </ResponsiveContainer>
              </div>
            </div>

            {/* System Status Panel */}
            <div className="rounded-2xl bg-white/5 border border-white/10 p-6">
              <h2 className="text-lg font-semibold text-white mb-6">System Status</h2>
              
              <div className="space-y-4">
                {/* LED Status */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/5">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isDark ? "bg-emerald-500/20" : "bg-slate-700/50"
                    }`}>
                      <svg className={`w-5 h-5 ${isDark ? "text-emerald-400" : "text-slate-500"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M9 18h6M10 22h4M12 2v1M12 8v1m0-5a4 4 0 0 0-4 4 6 6 0 0 0 1.3 3.7l1 1.3H14l.7-1.3A6 6 0 0 0 16 8a4 4 0 0 0-4-4Z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">LED Light</p>
                      <p className="text-xs text-slate-400">Auto control</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    isDark
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-slate-700 text-slate-400"
                  }`}>
                    {isDark ? "ON" : "OFF"}
                  </span>
                </div>

                {/* Bin Lid Status */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/5">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      motionDetected && !trashFull ? "bg-emerald-500/20" : "bg-slate-700/50"
                    }`}>
                      <svg className={`w-5 h-5 ${motionDetected && !trashFull ? "text-emerald-400" : "text-slate-500"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14Z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">Bin Lid</p>
                      <p className="text-xs text-slate-400">Servo control</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    motionDetected && !trashFull
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-slate-700 text-slate-400"
                  }`}>
                    {motionDetected && !trashFull ? "OPEN" : "CLOSED"}
                  </span>
                </div>

                {/* Camera Status */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-white/5">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      motionDetected ? "bg-blue-500/20" : "bg-slate-700/50"
                    }`}>
                      <svg className={`w-5 h-5 ${motionDetected ? "text-blue-400" : "text-slate-500"}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="m16 10 5-3v10l-5-3v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v2Z" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">Camera</p>
                      <p className="text-xs text-slate-400">Object detection</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    motionDetected
                      ? "bg-blue-500/20 text-blue-400"
                      : "bg-slate-700 text-slate-400"
                  }`}>
                    {motionDetected ? "ACTIVE" : "IDLE"}
                  </span>
                </div>

                {/* Bin Capacity */}
                <div className="p-4 rounded-xl bg-white/5">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm font-medium text-white">Bin Capacity</p>
                    <span className={`text-sm font-bold ${trashFull ? "text-red-400" : "text-emerald-400"}`}>
                      {latest?.esp32_trash_level !== undefined
                        ? `${Math.max(0, Math.min(100, Math.round((1 - latest.esp32_trash_level / 100) * 100)))}%`
                        : "--"}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        trashFull ? "bg-red-500" : "bg-gradient-to-r from-emerald-500 to-teal-500"
                      }`}
                      style={{
                        width: latest?.esp32_trash_level !== undefined
                          ? `${Math.max(0, Math.min(100, Math.round((1 - latest.esp32_trash_level / 100) * 100)))}%`
                          : "0%",
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 mt-2">
                    {trashFull ? "Please empty the bin" : "Sufficient space"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      <audio ref={smokeAudioRef} src={SMOKE_ALERT_SOUND} />
    </div>
  );
}
