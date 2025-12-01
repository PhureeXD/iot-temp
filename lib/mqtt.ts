import mqtt, { MqttClient } from "mqtt";

export interface SensorData {
  timestamp: number;
  esp32?: {
    mq2?: number; // Smoke sensor (MQ-135)
    temperature?: number; // MPU6050 temperature
    trash_level?: number; // HC-SR04 distance (trash level)
  };
  raspi?: {
    lux?: number; // BH1750FVI lux sensor
    pir?: number; // HC-SR501 PIR motion sensor (0 or 1)
  };
}

// MQTT topics
export const MQTT_TOPICS = {
  ESP32_MQ2: "esp32/mq135",
  ESP32_TEMPERATURE: "esp32/temperature",
  ESP32_TRASH_LEVEL: "esp32/trash_level",
  RASPI_LUX: "raspi/lux",
  RASPI_PIR: "raspi/pir",
} as const;

let mqttClient: MqttClient | null = null;
let currentData: SensorData = {
  timestamp: Date.now(),
};

const subscribers = new Set<(data: SensorData) => void>();

// Initialize MQTT connection
export function initMQTT() {
  if (mqttClient) {
    return mqttClient;
  }

  const brokerUrl = process.env.MQTT_BROKER_URL || "mqtt://localhost:1883";
  const username = process.env.MQTT_USERNAME;
  const password = process.env.MQTT_PASSWORD;

  // Check if using secure connection
  const isSecure = brokerUrl.startsWith("mqtts://") || brokerUrl.startsWith("wss://");

  const options: mqtt.IClientOptions = {
    reconnectPeriod: 5000,
    connectTimeout: 30000,
    keepalive: 60,
    clean: true,
  };

  // Configure TLS for secure connections
  if (isSecure) {
    options.rejectUnauthorized = true; // Verify server certificate
    // For HiveMQ Cloud, we trust the default CA certificates
  }

  // Set credentials if provided
  if (username) {
    options.username = username;
  }
  if (password) {
    options.password = password;
  }

  // Validate that credentials are provided for secure connections
  if (isSecure && (!username || !password)) {
    console.error("MQTT Error: Username and password are required for secure connections");
    throw new Error("MQTT credentials missing for secure connection");
  }

  console.log(`Connecting to MQTT broker: ${brokerUrl.replace(/:[^:@]*@/, ":****@")}`); // Hide password in logs
  if (username) {
    console.log(`Using username: ${username}`);
  }
  
  mqttClient = mqtt.connect(brokerUrl, options);

  mqttClient.on("connect", () => {
    console.log("MQTT connected");
    // Subscribe to all topics
    const topics = Object.values(MQTT_TOPICS);
    mqttClient?.subscribe(topics, (err) => {
      if (err) {
        console.error("MQTT subscription error:", err);
      } else {
        console.log(`Subscribed to topics: ${topics.join(", ")}`);
      }
    });
  });

  mqttClient.on("message", (topic, message) => {
    try {
      const value = parseFloat(message.toString());
      if (isNaN(value)) {
        console.warn(`Invalid numeric value from topic ${topic}: ${message.toString()}`);
        return;
      }

      const now = Date.now();
      currentData.timestamp = now;

      // Update data based on topic
      if (topic === MQTT_TOPICS.ESP32_MQ2) {
        if (!currentData.esp32) currentData.esp32 = {};
        currentData.esp32.mq2 = value;
      } else if (topic === MQTT_TOPICS.ESP32_TEMPERATURE) {
        if (!currentData.esp32) currentData.esp32 = {};
        currentData.esp32.temperature = value;
      } else if (topic === MQTT_TOPICS.ESP32_TRASH_LEVEL) {
        if (!currentData.esp32) currentData.esp32 = {};
        currentData.esp32.trash_level = value;
      } else if (topic === MQTT_TOPICS.RASPI_LUX) {
        if (!currentData.raspi) currentData.raspi = {};
        currentData.raspi.lux = value;
      } else if (topic === MQTT_TOPICS.RASPI_PIR) {
        if (!currentData.raspi) currentData.raspi = {};
        currentData.raspi.pir = value;
      }

      // Notify all subscribers
      const dataCopy = JSON.parse(JSON.stringify(currentData));
      subscribers.forEach((callback) => callback(dataCopy));
    } catch (error) {
      console.error(`Error processing MQTT message from ${topic}:`, error);
    }
  });

  mqttClient.on("error", (error) => {
    console.error("MQTT error:", error);
    if (error.message.includes("Not authorized") || (error as any).code === 5) {
      console.error("MQTT Authentication failed. Please check your username and password in .env.local");
    } else if (error.message.includes("EHOSTUNREACH") || error.message.includes("ENOTFOUND")) {
      console.error("MQTT Host unreachable. Please check your MQTT_BROKER_URL in .env.local");
      console.error("For HiveMQ Cloud, use: mqtts://your-cluster-id.s1.eu.hivemq.cloud:8883");
    }
  });

  mqttClient.on("close", () => {
    console.log("MQTT connection closed");
  });

  mqttClient.on("offline", () => {
    console.log("MQTT client offline");
  });

  return mqttClient;
}

// Get current sensor data
export function getCurrentData(): SensorData {
  return JSON.parse(JSON.stringify(currentData));
}

// Subscribe to sensor data updates
export function subscribe(callback: (data: SensorData) => void): () => void {
  subscribers.add(callback);
  // Immediately send current data
  callback(getCurrentData());
  // Return unsubscribe function
  return () => {
    subscribers.delete(callback);
  };
}

// Close MQTT connection
export function closeMQTT() {
  if (mqttClient) {
    mqttClient.end();
    mqttClient = null;
  }
  subscribers.clear();
}

