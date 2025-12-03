import { InfluxDB, Point, WriteApi, QueryApi } from "@influxdata/influxdb-client";
import { SensorData } from "./mqtt";

export interface TimeSeriesRecord {
  timestamp: number;
  esp32_mq2?: number;
  esp32_temperature?: number;
  esp32_trash_level?: number;
  raspi_lux?: number;
  raspi_pir?: number;
}

// InfluxDB configuration
const INFLUX_URL = process.env.INFLUX_URL || "http://localhost:8086";
const INFLUX_TOKEN = process.env.INFLUX_TOKEN || "";
const INFLUX_ORG = process.env.INFLUX_ORG || "my-org";
const INFLUX_BUCKET = process.env.INFLUX_BUCKET || "iot-sensors";
const INFLUX_MEASUREMENT = "sensor_data";

let writeApi: WriteApi | null = null;
let queryApi: QueryApi | null = null;
let influxDB: InfluxDB | null = null;
let initialized = false;

// Initialize InfluxDB connection
export function initInfluxDB() {
  if (initialized && influxDB) {
    return { writeApi, queryApi };
  }

  if (!INFLUX_TOKEN) {
    console.warn("INFLUX_TOKEN not set. Time-series data will not be stored.");
    return { writeApi: null, queryApi: null };
  }

  try {
    influxDB = new InfluxDB({
      url: INFLUX_URL,
      token: INFLUX_TOKEN,
    });

    writeApi = influxDB.getWriteApi(INFLUX_ORG, INFLUX_BUCKET, "ns");
    queryApi = influxDB.getQueryApi(INFLUX_ORG);

    // Configure write API
    writeApi.useDefaultTags({ source: "iot-dashboard" });

    console.log(`InfluxDB initialized: ${INFLUX_URL}`);
    console.log(`Bucket: ${INFLUX_BUCKET}, Org: ${INFLUX_ORG}`);
    initialized = true;

    return { writeApi, queryApi };
  } catch (error) {
    console.error("Error initializing InfluxDB:", error);
    return { writeApi: null, queryApi: null };
  }
}

// Add a new record to InfluxDB
export async function addRecord(data: SensorData): Promise<void> {
  if (!writeApi) {
    const { writeApi: api } = initInfluxDB();
    if (!api) {
      console.warn("InfluxDB not available, skipping record");
      return;
    }
    writeApi = api;
  }

  try {
    const point = new Point(INFLUX_MEASUREMENT)
      .timestamp(new Date(data.timestamp));

    // Add ESP32 sensor data
    if (data.esp32?.mq2 !== undefined) {
      point.floatField("esp32_mq2", data.esp32.mq2);
    }
    if (data.esp32?.temperature !== undefined) {
      point.floatField("esp32_temperature", data.esp32.temperature);
    }
    if (data.esp32?.trash_level !== undefined) {
      point.floatField("esp32_trash_level", data.esp32.trash_level);
    }

    // Add Raspberry Pi sensor data
    if (data.raspi?.lux !== undefined) {
      point.floatField("raspi_lux", data.raspi.lux);
    }
    if (data.raspi?.pir !== undefined) {
      point.floatField("raspi_pir", data.raspi.pir);
    }

    writeApi.writePoint(point);
    
    // Flush periodically (InfluxDB client handles batching)
    // We'll flush on every write for real-time data
    await writeApi.flush();
    
    // Log successful write (only occasionally to avoid spam)
    if (Math.random() < 0.1) { // Log ~10% of writes
      console.log("✅ Data written to InfluxDB:", {
        timestamp: new Date(data.timestamp).toISOString(),
        hasEsp32: !!data.esp32,
        hasRaspi: !!data.raspi,
      });
    }
  } catch (error) {
    console.error("Error writing to InfluxDB:", error);
  }
}

// Get records within a time range
export async function getRecords(
  startTime?: number,
  endTime?: number,
  limit?: number
): Promise<TimeSeriesRecord[]> {
  if (!queryApi) {
    const { queryApi: api } = initInfluxDB();
    if (!api) {
      console.warn("InfluxDB not available");
      return [];
    }
    queryApi = api;
  }

  try {
    // For getLatestRecords, use shorter range to get recent data
    const defaultRange = limit ? "-24h" : "-30d";
    
    const start = startTime 
      ? new Date(startTime).toISOString() 
      : defaultRange;
    
    const end = endTime 
      ? new Date(endTime).toISOString() 
      : "now()";
    
    console.log(`Querying InfluxDB: range(${start}, ${end}), limit: ${limit || "none"}`);

    // Use tail() to get the latest N records (instead of limit which gets first N)
    const limitClause = limit ? `|> tail(n: ${limit})` : "";

    // Build Flux query
    // Note: We need to keep _time in the pivot to preserve timestamps
    let fluxQuery = `
      from(bucket: "${INFLUX_BUCKET}")
        |> range(start: ${start}, stop: ${end})
        |> filter(fn: (r) => r["_measurement"] == "${INFLUX_MEASUREMENT}")
        |> filter(fn: (r) => r["_field"] == "esp32_mq2" or 
                              r["_field"] == "esp32_temperature" or 
                              r["_field"] == "esp32_trash_level" or 
                              r["_field"] == "raspi_lux" or 
                              r["_field"] == "raspi_pir")
        |> pivot(rowKey: ["_time"], columnKey: ["_field"], valueColumn: "_value")
        |> sort(columns: ["_time"])
    `;
    
    if (limitClause) {
      fluxQuery += `        ${limitClause}`;
    }

    const records: TimeSeriesRecord[] = [];
    const recordMap = new Map<number, TimeSeriesRecord>();

    await new Promise<void>((resolve, reject) => {
      queryApi!.queryRows(fluxQuery, {
        next(row, tableMeta) {
          const tableObject = tableMeta.toObject(row);
          
          // Extract timestamp from _time field (after pivot, _time is still available)
          let timestamp: number;
          const timeValue = tableObject._time;
          
          if (timeValue) {
            // _time can be a string (ISO format) or a number (nanoseconds since epoch)
            if (typeof timeValue === 'string') {
              timestamp = new Date(timeValue).getTime();
            } else if (typeof timeValue === 'number') {
              // InfluxDB returns time in nanoseconds, convert to milliseconds
              timestamp = Math.floor(timeValue / 1000000);
            } else {
              console.warn("⚠️  Unexpected _time type:", typeof timeValue, timeValue);
              timestamp = Date.now();
            }
          } else {
            // Fallback: use current time if _time is missing (shouldn't happen)
            console.warn("⚠️  Missing _time field in InfluxDB query result. Row keys:", Object.keys(tableObject));
            timestamp = Date.now();
          }
          
          if (!recordMap.has(timestamp)) {
            recordMap.set(timestamp, { timestamp });
          }
          
          const record = recordMap.get(timestamp)!;
          
          // After pivot, fields become columns - check for each sensor field
          if (tableObject.esp32_mq2 !== null && tableObject.esp32_mq2 !== undefined) {
            record.esp32_mq2 = Number(tableObject.esp32_mq2);
          }
          if (tableObject.esp32_temperature !== null && tableObject.esp32_temperature !== undefined) {
            record.esp32_temperature = Number(tableObject.esp32_temperature);
          }
          if (tableObject.esp32_trash_level !== null && tableObject.esp32_trash_level !== undefined) {
            record.esp32_trash_level = Number(tableObject.esp32_trash_level);
          }
          if (tableObject.raspi_lux !== null && tableObject.raspi_lux !== undefined) {
            record.raspi_lux = Number(tableObject.raspi_lux);
          }
          if (tableObject.raspi_pir !== null && tableObject.raspi_pir !== undefined) {
            record.raspi_pir = Number(tableObject.raspi_pir);
          }
        },
        error(error) {
          console.error("InfluxDB query error:", error);
          reject(error);
        },
        complete() {
          resolve();
        },
      });
    });

    // Convert map to array and sort by timestamp
    const result = Array.from(recordMap.values()).sort((a, b) => a.timestamp - b.timestamp);
    
    console.log(`✅ InfluxDB query returned ${result.length} records`);
    if (result.length === 0) {
      console.warn("⚠️  No data found in InfluxDB. Make sure data is being written.");
    } else if (result.length > 0) {
      // Log timestamp range for debugging
      const firstTimestamp = new Date(result[0].timestamp).toISOString();
      const lastTimestamp = new Date(result[result.length - 1].timestamp).toISOString();
      console.log(`📊 Timestamp range: ${firstTimestamp} to ${lastTimestamp}`);
      
      // Check if all timestamps are the same (potential issue)
      const uniqueTimestamps = new Set(result.map(r => r.timestamp));
      if (uniqueTimestamps.size === 1) {
        console.warn("⚠️  WARNING: All records have the same timestamp! This might indicate a data writing issue.");
      }
    }
    
    return result;
  } catch (error) {
    console.error("Error querying InfluxDB:", error);
    return [];
  }
}

// Get latest N records
export async function getLatestRecords(count: number): Promise<TimeSeriesRecord[]> {
  return getRecords(undefined, undefined, count);
}

// Initialize InfluxDB
export async function initTimeSeries() {
  initInfluxDB();
  console.log("InfluxDB time-series database initialized");
}

// Close InfluxDB connections
export async function closeInfluxDB() {
  if (writeApi) {
    await writeApi.close();
    writeApi = null;
  }
  initialized = false;
}

