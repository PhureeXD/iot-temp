import { NextResponse } from "next/server";
import { getRecords, getLatestRecords, initTimeSeries } from "@/lib/influxdb";

// Initialize time-series on first import
let initialized = false;

async function ensureInitialized() {
  if (!initialized) {
    await initTimeSeries();
    initialized = true;
  }
}

export async function GET(request: Request) {
  try {
    await ensureInitialized();
    
    const { searchParams } = new URL(request.url);
    const startTime = searchParams.get("startTime");
    const endTime = searchParams.get("endTime");
    const limit = searchParams.get("limit");

    let records;
    
    if (limit) {
      // Get latest N records
      records = await getLatestRecords(parseInt(limit, 10));
    } else {
      // Get records in time range
      const start = startTime ? parseInt(startTime, 10) : undefined;
      const end = endTime ? parseInt(endTime, 10) : undefined;
      const limitNum = limit ? parseInt(limit, 10) : undefined;
      records = await getRecords(start, end, limitNum);
    }

    return NextResponse.json(records);
  } catch (error) {
    console.error("Error getting historical sensor data:", error);
    return NextResponse.json(
      { error: "Failed to get historical data" },
      { status: 500 }
    );
  }
}

