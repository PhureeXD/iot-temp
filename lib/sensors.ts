import { SensorData } from "./mqtt";

export interface SensorsData {
  esp32_mq2?: number; // Smoke sensor (MQ-135)
  esp32_temperature?: number; // MPU6050 temperature
  esp32_trash_level?: number; // HC-SR04 distance (trash level)
  raspi_lux?: number; // BH1750FVI lux sensor
  raspi_pir?: number; // HC-SR501 PIR motion sensor (0 or 1)
  timestamp: number;
  history?: {
    t: number;
    esp32_mq2?: number;
    esp32_temperature?: number;
    esp32_trash_level?: number;
    raspi_lux?: number;
    raspi_pir?: number;
  }[];
}

// Convert MQTT SensorData to SensorsData format
function convertSensorData(data: SensorData): SensorsData {
  return {
    esp32_mq2: data.esp32?.mq2,
    esp32_temperature: data.esp32?.temperature,
    esp32_trash_level: data.esp32?.trash_level,
    raspi_lux: data.raspi?.lux,
    raspi_pir: data.raspi?.pir,
    timestamp: data.timestamp,
  };
}

// Subscribe to sensor data updates via Server-Sent Events
export function subscribeSensors(
  callback: (data: SensorsData) => void
): () => void {
  let eventSource: EventSource | null = null;
  let pollingInterval: NodeJS.Timeout | null = null;
  let historyLoaded = false;
  let usePolling = false;

  // Fallback polling function
  const startPolling = () => {
    if (pollingInterval) return; // Already polling
    
    usePolling = true;
    const poll = async () => {
      try {
        const [currentRes, historyRes] = await Promise.all([
          fetch("/api/sensors/current"),
          fetch("/api/sensors/history?limit=300"),
        ]);

        const current: SensorData = await currentRes.json();
        const history: any[] = await historyRes.json();

        const sensorData = convertSensorData(current);
        sensorData.history = history.map((r) => ({
          t: r.timestamp,
          esp32_mq2: r.esp32_mq2,
          esp32_temperature: r.esp32_temperature,
          esp32_trash_level: r.esp32_trash_level,
          raspi_lux: r.raspi_lux,
          raspi_pir: r.raspi_pir,
        }));

        callback(sensorData);
      } catch (error) {
        console.error("Error polling sensor data:", error);
      }
    };

    poll(); // Initial poll
    pollingInterval = setInterval(poll, 2000); // Poll every 2 seconds
  };

  // Load initial history
  fetch("/api/sensors/history?limit=300")
    .then((res) => res.json())
    .then((history) => {
      historyLoaded = true;
    })
    .catch((err) => {
      console.error("Error loading history:", err);
      historyLoaded = true;
    });

  try {
    eventSource = new EventSource("/api/sensors/stream");

    eventSource.onmessage = (event) => {
      try {
        const mqttData: SensorData = JSON.parse(event.data);
        const sensorData = convertSensorData(mqttData);

        // Load history if not loaded yet
        if (!historyLoaded) {
          fetch("/api/sensors/history?limit=300")
            .then((res) => res.json())
            .then((history) => {
              sensorData.history = history.map((r: any) => ({
                t: r.timestamp,
                esp32_mq2: r.esp32_mq2,
                esp32_temperature: r.esp32_temperature,
                esp32_trash_level: r.esp32_trash_level,
                raspi_lux: r.raspi_lux,
                raspi_pir: r.raspi_pir,
              }));
              callback(sensorData);
            })
            .catch(() => {
              callback(sensorData);
            });
        } else {
          // Don't append to history here - history is loaded separately
          // Just send the current data, frontend will handle history separately
          callback(sensorData);
        }
      } catch (error) {
        console.error("Error parsing sensor data:", error);
      }
    };

    eventSource.onerror = () => {
      // Fallback to polling if SSE fails
      if (eventSource && !usePolling) {
        eventSource.close();
        eventSource = null;
        startPolling();
      }
    };
  } catch (error) {
    console.error("Error creating EventSource:", error);
    // Fallback to polling
    startPolling();
  }

  // Return unsubscribe function
  return () => {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
    }
  };
}

export const usingMockData = false; // MQTT-based, no mock data

