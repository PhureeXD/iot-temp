import { NextResponse } from "next/server";
import { getCurrentData, initMQTT } from "@/lib/mqtt";
import { addRecord, initTimeSeries } from "@/lib/influxdb";

// Initialize MQTT and time-series on first import
let initialized = false;

async function ensureInitialized() {
  if (!initialized) {
    await initTimeSeries();
    initMQTT();
    
    // Subscribe to data updates and store in time-series
    const { subscribe } = await import("@/lib/mqtt");
    subscribe((data) => {
      addRecord(data);
    });
    
    initialized = true;
  }
}

export async function GET() {
  try {
    await ensureInitialized();
    const data = getCurrentData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error getting current sensor data:", error);
    return NextResponse.json(
      { error: "Failed to get sensor data" },
      { status: 500 }
    );
  }
}

