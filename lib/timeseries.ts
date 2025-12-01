import { SensorData } from "./mqtt";
import { promises as fs } from "fs";
import path from "path";

export interface TimeSeriesRecord {
  timestamp: number;
  esp32_mq2?: number;
  esp32_temperature?: number;
  esp32_trash_level?: number;
  raspi_lux?: number;
  raspi_pir?: number;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "timeseries.json");
const MAX_RECORDS = 10000; // Keep last 10k records in memory
const FLUSH_INTERVAL = 30000; // Flush to disk every 30 seconds

let records: TimeSeriesRecord[] = [];
let flushTimer: NodeJS.Timeout | null = null;

// Ensure data directory exists
async function ensureDataDir() {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
  } catch (error) {
    console.error("Error creating data directory:", error);
  }
}

// Load existing data from disk
export async function loadTimeSeriesData(): Promise<TimeSeriesRecord[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(data);
    records = Array.isArray(parsed) ? parsed : [];
    // Keep only recent records
    if (records.length > MAX_RECORDS) {
      records = records.slice(-MAX_RECORDS);
    }
    console.log(`Loaded ${records.length} time-series records`);
    return records;
  } catch (error: any) {
    if (error.code === "ENOENT") {
      // File doesn't exist yet, start fresh
      records = [];
      return records;
    }
    console.error("Error loading time-series data:", error);
    records = [];
    return records;
  }
}

// Save data to disk
async function saveTimeSeriesData() {
  try {
    await ensureDataDir();
    await fs.writeFile(DATA_FILE, JSON.stringify(records, null, 2), "utf-8");
  } catch (error) {
    console.error("Error saving time-series data:", error);
  }
}

// Add a new record
export function addRecord(data: SensorData) {
  const record: TimeSeriesRecord = {
    timestamp: data.timestamp,
    esp32_mq2: data.esp32?.mq2,
    esp32_temperature: data.esp32?.temperature,
    esp32_trash_level: data.esp32?.trash_level,
    raspi_lux: data.raspi?.lux,
    raspi_pir: data.raspi?.pir,
  };

  records.push(record);

  // Keep only recent records in memory
  if (records.length > MAX_RECORDS) {
    records = records.slice(-MAX_RECORDS);
  }

  // Start flush timer if not already running
  if (!flushTimer) {
    flushTimer = setTimeout(() => {
      saveTimeSeriesData();
      flushTimer = null;
    }, FLUSH_INTERVAL);
  }
}

// Get records within a time range
export function getRecords(
  startTime?: number,
  endTime?: number,
  limit?: number
): TimeSeriesRecord[] {
  let filtered = records;

  if (startTime) {
    filtered = filtered.filter((r) => r.timestamp >= startTime);
  }
  if (endTime) {
    filtered = filtered.filter((r) => r.timestamp <= endTime);
  }

  if (limit) {
    filtered = filtered.slice(-limit);
  }

  return filtered;
}

// Get latest N records
export function getLatestRecords(count: number): TimeSeriesRecord[] {
  return records.slice(-count);
}

// Initialize time-series storage
export async function initTimeSeries() {
  await loadTimeSeriesData();
  // Set up periodic flush
  setInterval(() => {
    if (records.length > 0) {
      saveTimeSeriesData();
    }
  }, FLUSH_INTERVAL);
}

// Force save to disk
export async function flushTimeSeries() {
  await saveTimeSeriesData();
}

