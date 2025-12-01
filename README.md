# Smart Trash Bin Dashboard

Next.js 15 App Router + Tailwind CSS dashboard for real-time IoT sensor monitoring using MQTT message queue and time-series data storage.

## Features

- **ESP32 Sensors**: MQ-135 Smoke, MPU6050 Temperature, HC-SR04 Trash Level
- **Raspberry Pi Sensors**: BH1750FVI Lux, HC-SR501 PIR Motion
- **MQTT Integration**: Real-time data streaming via MQTT message queue
- **Time-Series Database**: InfluxDB for efficient historical data storage and queries
- **Real-time Dashboard**: Live sensor readings with visual indicators
- **Historical Charts**: Interactive charts for all sensor metrics using Recharts
- **Alert System**: Toast notifications for critical events (smoke, temperature, trash full)
- **System Status**: Real-time status of LED, motion detection, and trash level

## Architecture

### MQTT Topics

The system subscribes to the following MQTT topics:

- `esp32/mq135` - Smoke sensor (MQ-135) readings in ppm
- `esp32/temperature` - Temperature from MPU6050 in °C
- `esp32/trash_level` - Trash level from HC-SR04 in cm
- `raspi/lux` - Light intensity from BH1750FVI in lx
- `raspi/pir` - Motion detection from HC-SR501 (0 or 1)

### Data Flow

1. ESP32 and Raspberry Pi publish sensor data to MQTT topics
2. Next.js server subscribes to all topics via MQTT client
3. Data is stored in InfluxDB time-series database
4. Web dashboard receives real-time updates via Server-Sent Events (SSE)
5. Historical data is available via REST API with efficient time-series queries

## Getting Started

### Prerequisites

- Node.js 18+ and pnpm
- MQTT broker (e.g., Mosquitto, HiveMQ, or cloud MQTT service)

### Installation

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Configure MQTT broker connection:

   Create a `.env.local` file:

   **For HiveMQ Cloud (Recommended)**:

   ```env
   MQTT_BROKER_URL=mqtts://your-cluster-id.s1.eu.hivemq.cloud:8883
   MQTT_USERNAME=your-username
   MQTT_PASSWORD=your-password
   ```

   See [HIVEMQ_SETUP.md](./HIVEMQ_SETUP.md) for detailed setup instructions.

   **For Local Broker (Port 1883)**:

   ```env
   MQTT_BROKER_URL=mqtt://localhost:1883
   # Optional: MQTT authentication
   # MQTT_USERNAME=your_username
   # MQTT_PASSWORD=your_password
   ```

   See [MQTT_SETUP.md](./MQTT_SETUP.md) for local setup instructions.

   **For Local Broker**:

   ```env
   MQTT_BROKER_URL=mqtt://localhost:1883
   # Optional: MQTT authentication
   # MQTT_USERNAME=your_username
   # MQTT_PASSWORD=your_password
   ```

   See [MQTT_SETUP.md](./MQTT_SETUP.md) for local setup instructions.

3. Configure InfluxDB time-series database:

   Add to `.env.local`:

   **For InfluxDB Cloud (Free Tier)**:
   ```env
   INFLUX_URL=https://us-east-1-1.aws.cloud2.influxdata.com
   INFLUX_TOKEN=your-api-token
   INFLUX_ORG=your-org-name
   INFLUX_BUCKET=iot-sensors
   ```

   **For Local InfluxDB**:
   ```env
   INFLUX_URL=http://localhost:8086
   INFLUX_TOKEN=your-api-token
   INFLUX_ORG=my-org
   INFLUX_BUCKET=iot-sensors
   ```

   See [INFLUXDB_SETUP.md](./INFLUXDB_SETUP.md) for detailed setup instructions.

4. Run the development server:

   ```bash
   pnpm dev
   ```

4. Open <http://localhost:3000>

### Running MQTT Broker Locally

If you need a local MQTT broker for testing:

```bash
# Using Docker
docker run -it -p 1883:1883 eclipse-mosquitto

# Or install Mosquitto
# macOS: brew install mosquitto
# Linux: sudo apt-get install mosquitto
```

## API Endpoints

### GET `/api/sensors/current`

Returns the latest sensor readings.

**Response:**

```json
{
  "timestamp": 1234567890,
  "esp32": {
    "mq2": 120.5,
    "temperature": 28.3,
    "trash_level": 30.2
  },
  "raspi": {
    "lux": 450.0,
    "pir": 1
  }
}
```

### GET `/api/sensors/history`

Returns historical sensor data.

**Query Parameters:**

- `limit` (optional): Number of recent records to return
- `startTime` (optional): Start timestamp (milliseconds)
- `endTime` (optional): End timestamp (milliseconds)

**Example:**

```
GET /api/sensors/history?limit=300
GET /api/sensors/history?startTime=1234567890&endTime=1234567999
```

### GET `/api/sensors/stream`

Server-Sent Events (SSE) endpoint for real-time updates. The client automatically subscribes to this for live data.

## Thresholds

Edit thresholds in `app/page.tsx`:

```ts
const luxThreshold = 400; // below = dark (hand detected, LED ON)
const trashLevelThreshold = 25; // below = trash full (cm)
const smokeThreshold = 150; // above = danger (ppm)
const temperatureThreshold = 35; // above = hot (°C)
```

## System Logic

The dashboard reflects the control logic:

- **LED Control**: ON when `raspi_lux < luxThreshold` (hand detected)
- **Motion Detection**: Alert when `raspi_pir === 1`
- **Trash Full**: Warning when `esp32_trash_level < trashLevelThreshold`
- **Camera & Lid Control**:
  - Camera activates when motion detected
  - Lid opens if trash not full AND plastic bottle detected (object detection handled by Raspberry Pi)

## Data Storage

Time-series data is stored in `data/timeseries.json`. The system:

- Keeps last 10,000 records in memory
- Flushes to disk every 30 seconds
- Automatically loads on server start

For production, consider migrating to a proper time-series database (InfluxDB, TimescaleDB, etc.).

## Project Structure

```
├── app/
│   ├── api/
│   │   └── sensors/
│   │       ├── current/route.ts    # Current sensor data API
│   │       ├── history/route.ts    # Historical data API
│   │       └── stream/route.ts     # SSE stream API
│   ├── page.tsx                    # Main dashboard page
│   └── layout.tsx
├── components/
│   ├── SensorIcon.tsx              # Sensor display component
│   └── Toasts.tsx                  # Alert notifications
├── lib/
│   ├── mqtt.ts                     # MQTT client and subscription
│   ├── timeseries.ts               # Time-series storage
│   └── sensors.ts                  # Frontend sensor service
└── data/
    └── timeseries.json              # Stored historical data (gitignored)
```

## Extending the System

### Adding New Sensors

1. Add MQTT topic in `lib/mqtt.ts`:

   ```ts
   export const MQTT_TOPICS = {
     // ... existing topics
     NEW_SENSOR: "device/new_sensor",
   };
   ```

2. Update `SensorData` interface in `lib/mqtt.ts`

3. Add message handler in MQTT client

4. Add sensor icon in `components/SensorIcon.tsx`

5. Update dashboard in `app/page.tsx`

### Production Deployment

- Use environment variables for MQTT credentials
- Consider using a managed MQTT service (HiveMQ Cloud, AWS IoT Core, etc.)
- Migrate time-series storage to a proper database
- Add authentication/authorization for API endpoints
- Set up monitoring and logging
- Configure CORS if needed for cross-origin requests

## License

Private / educational project.
