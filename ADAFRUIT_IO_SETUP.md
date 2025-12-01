# Adafruit IO Setup Guide

This guide will help you set up Adafruit IO as your MQTT broker for the Smart Trash Bin Dashboard.

## Why Adafruit IO?

- ✅ **Supports Port 1883** - Perfect for ESP32 (no TLS required)
- ✅ **Free Tier Available** - Great for hobby projects
- ✅ **Easy Setup** - Simple web interface
- ✅ **Built-in Dashboard** - Visualize data in Adafruit IO dashboard
- ✅ **Mobile App** - Monitor from anywhere

## Step 1: Create Adafruit IO Account

1. **Sign up for Adafruit IO**:

   - Go to https://io.adafruit.com/
   - Click "Sign Up" or "Get Started for Free"
   - Create an account (free tier available)

2. **Get Your Credentials**:
   - After logging in, go to "My Key" (top right)
   - Copy your **Username** (e.g., `yourusername`)
   - Copy your **Active Key** (this is your password for MQTT)
   - Save these securely!

## Step 2: Create Feeds

Adafruit IO uses "feeds" instead of topics. Create feeds for each sensor:

1. Go to "Feeds" → "New Feed"
2. Create the following feeds:
   - `esp32-mq135` (for smoke sensor)
   - `esp32-temperature` (for temperature)
   - `esp32-trash-level` (for trash level)
   - `raspi-lux` (for light sensor)
   - `raspi-pir` (for motion sensor)

**Note**: Adafruit IO feed names use hyphens, but we'll map them to MQTT topics with slashes.

## Step 3: Configure Your Next.js App

1. **Update `.env.local` file**:

   ```env
   # Adafruit IO Configuration
   MQTT_BROKER_URL=mqtt://io.adafruit.com:1883
   MQTT_USERNAME=your-adafruit-username
   MQTT_PASSWORD=your-adafruit-active-key
   ```

   **Important**:

   - Use `mqtt://` for port 1883 (unencrypted)
   - Use `mqtts://` for port 8883 (TLS)
   - Replace `your-adafruit-username` with your Adafruit IO username
   - Replace `your-adafruit-active-key` with your Active Key (from "My Key")

2. **Example**:

   ```env
   MQTT_BROKER_URL=mqtt://io.adafruit.com:1883
   MQTT_USERNAME=your-adafruit-username
   MQTT_PASSWORD=your-adafruit-active-key
   ```

   **Note**: Your Active Key starts with `aio_` and should be kept secret. Never commit it to version control.

## Step 4: Update MQTT Topics Mapping

Adafruit IO uses feed names with hyphens, but we need to map them to our topic structure. Update `lib/mqtt.ts` to handle Adafruit IO's feed format:

**Adafruit IO Topic Format**: `username/feeds/feedname`

For example:

- `johnsmith/feeds/esp32-mq135`
- `johnsmith/feeds/esp32-temperature`

## Step 5: Configure ESP32

Update your ESP32 Arduino code to connect to Adafruit IO:

```cpp
#include <WiFi.h>
#include <PubSubClient.h>

// WiFi credentials
const char* ssid = "YourWiFi";
const char* password = "YourWiFiPassword";

// Adafruit IO credentials
const char* mqtt_server = "io.adafruit.com";
const int mqtt_port = 1883;  // Port 1883 (unencrypted)
const char* mqtt_user = "your-adafruit-username";
const char* mqtt_pass = "your-adafruit-active-key";  // Your Active Key

// Use regular WiFiClient (no TLS needed for port 1883)
WiFiClient espClient;
PubSubClient client(espClient);

void setup() {
  Serial.begin(115200);

  // Connect to WiFi
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWiFi connected!");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());

  // Connect to MQTT broker
  client.setServer(mqtt_server, mqtt_port);

  while (!client.connected()) {
    Serial.print("Connecting to Adafruit IO...");
    if (client.connect("ESP32Client", mqtt_user, mqtt_pass)) {
      Serial.println("connected!");
    } else {
      Serial.print("failed, rc=");
      Serial.print(client.state());
      Serial.println(" retrying in 5 seconds");
      delay(5000);
    }
  }

  // Subscribe to topics (if needed)
  String subTopic = String(mqtt_user) + "/feeds/esp32-commands";
  client.subscribe(subTopic.c_str());
}

void loop() {
  client.loop();

  // Read sensors
  float smokeValue = analogRead(A0) * (5.0 / 1023.0) * 100;  // Example
  float tempValue = 25.5;  // Example from MPU6050
  float trashLevel = 30.0;  // Example from HC-SR04

  // Publish to Adafruit IO feeds
  // Format: username/feeds/feedname
  String username = String(mqtt_user);

  client.publish((username + "/feeds/esp32-mq135").c_str(), String(smokeValue).c_str());
  client.publish((username + "/feeds/esp32-temperature").c_str(), String(tempValue).c_str());
  client.publish((username + "/feeds/esp32-trash-level").c_str(), String(trashLevel).c_str());

  delay(1000);
}
```

## Step 6: Update MQTT Topic Mapping

Since Adafruit IO uses `username/feeds/feedname` format, you need to update the topic mapping in your code. The dashboard expects topics like `esp32/mq135`, but Adafruit IO uses `username/feeds/esp32-mq135`.

**Option 1**: Update `lib/mqtt.ts` to subscribe to Adafruit IO format:

```typescript
export const MQTT_TOPICS = {
  ESP32_MQ2: `${process.env.MQTT_USERNAME}/feeds/esp32-mq135`,
  ESP32_TEMPERATURE: `${process.env.MQTT_USERNAME}/feeds/esp32-temperature`,
  ESP32_TRASH_LEVEL: `${process.env.MQTT_USERNAME}/feeds/esp32-trash-level`,
  RASPI_LUX: `${process.env.MQTT_USERNAME}/feeds/raspi-lux`,
  RASPI_PIR: `${process.env.MQTT_USERNAME}/feeds/raspi-pir`,
} as const;
```

**Option 2**: Keep standard topics and use Adafruit IO's topic transformation (if available).

## Step 7: Test the Connection

### Test from your computer:

```bash
# Subscribe to all feeds
mosquitto_sub -h io.adafruit.com -p 1883 \
  -u your-username -P your-active-key \
  -t "your-username/feeds/#" -v

# Publish test data
mosquitto_pub -h io.adafruit.com -p 1883 \
  -u your-username -P your-active-key \
  -t "your-username/feeds/esp32-mq135" -m "120"
```

### Test from ESP32:

1. Upload the code to ESP32
2. Open Serial Monitor (115200 baud)
3. Check if ESP32 connects to WiFi and Adafruit IO
4. Verify data appears in Adafruit IO dashboard
5. Verify data appears in your Next.js dashboard

## Step 8: Monitor in Adafruit IO Dashboard

1. Go to https://io.adafruit.com/
2. Click on "Dashboards" → "New Dashboard"
3. Add blocks for each feed
4. Visualize your sensor data in real-time

## Free Tier Limits

- **30 data points per minute per feed**
- **30 days of data retention**
- **10 feeds**
- **5 dashboards**

## Troubleshooting

### Connection Issues:

1. **Check credentials**: Verify username and Active Key are correct
2. **Check feed names**: Ensure feed names match exactly (case-sensitive)
3. **Check rate limits**: Free tier has 30 points/minute limit per feed
4. **Check network**: ESP32 must have internet access

### Authentication Errors:

- Verify Active Key is correct (from "My Key" page)
- Ensure username matches your Adafruit IO username exactly
- Check if Active Key has expired (regenerate if needed)

### Topic Format Issues:

- Adafruit IO uses `username/feeds/feedname` format
- Feed names use hyphens, not slashes
- Make sure to include your username in the topic path

## Security Note

⚠️ **Port 1883 is unencrypted** - Data is sent in plain text. For production:

- Use port 8883 (TLS) with `mqtts://`
- Or use port 1883 only on trusted networks
- Your Active Key should be kept secret

## Next Steps

1. Create Adafruit IO account and get credentials
2. Create feeds for all sensors
3. Update `.env.local` with Adafruit IO credentials
4. Update `lib/mqtt.ts` to use Adafruit IO topic format
5. Update ESP32 code with Adafruit IO connection details
6. Test the connection
7. Monitor in Adafruit IO dashboard

For more information, visit: https://learn.adafruit.com/adafruit-io
