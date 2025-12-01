# EMQX Cloud Setup Guide

This guide will help you set up EMQX Cloud as your MQTT broker for the Smart Trash Bin Dashboard.

## Why EMQX?

- ✅ **Supports Port 1883** - Perfect for ESP32 (no TLS required)
- ✅ **Free Tier Available** - 1M messages/month
- ✅ **Global Deployment** - Low latency worldwide
- ✅ **Easy Setup** - Simple configuration
- ✅ **Web Dashboard** - Monitor connections and messages

## Step 1: Create EMQX Cloud Account

1. **Sign up for EMQX Cloud**:
   - Go to https://www.emqx.com/en/cloud
   - Click "Start Free" or "Sign Up"
   - Create an account (free tier available)

2. **Create a Deployment**:
   - After logging in, click "New Deployment"
   - Choose **Standard** plan (Free tier)
   - Select a region closest to you
   - Choose deployment name (e.g., "smart-trash-bin")
   - Click "Create"

## Step 2: Get Connection Details

Once your deployment is created:

1. **Find your deployment endpoint**:
   - In the deployment dashboard, you'll see your connection details
   - Format: `xxxxx.emqx.cloud` (or similar)
   - Note the **Port 1883** (unencrypted MQTT)

2. **Create Authentication**:
   - Go to "Authentication" → "Password Based"
   - Click "Add"
   - Enter a username (e.g., `iot-user`)
   - Enter a password (save this securely!)
   - Click "Save"

3. **Note the connection details**:
   - **Host**: `xxxxx.emqx.cloud` (from deployment)
   - **Port**: `1883` (unencrypted) or `8883` (TLS)
   - **Username**: The username you created
   - **Password**: The password you created

## Step 3: Configure Your Next.js App

1. **Update `.env.local` file**:

   ```env
   # EMQX Cloud Configuration
   MQTT_BROKER_URL=mqtt://xxxxx.emqx.cloud:1883
   MQTT_USERNAME=your-username
   MQTT_PASSWORD=your-password
   ```

   **Important**:
   - Use `mqtt://` (not `mqtts://`) for port 1883
   - Use `mqtts://` for port 8883 (TLS)
   - Replace `xxxxx.emqx.cloud` with your actual deployment URL
   - Replace `your-username` and `your-password` with your credentials

2. **Example**:
   ```env
   MQTT_BROKER_URL=mqtt://abc123def456.emqx.cloud:1883
   MQTT_USERNAME=iot-user
   MQTT_PASSWORD=MySecurePassword123!
   ```

## Step 4: Configure ESP32

Update your ESP32 Arduino code to connect to EMQX Cloud:

```cpp
#include <WiFi.h>
#include <PubSubClient.h>

// WiFi credentials
const char* ssid = "YourWiFi";
const char* password = "YourWiFiPassword";

// EMQX Cloud credentials
const char* mqtt_server = "xxxxx.emqx.cloud";  // Your deployment URL
const int mqtt_port = 1883;  // Port 1883 (unencrypted)
const char* mqtt_user = "your-username";
const char* mqtt_pass = "your-password";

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
    Serial.print("Connecting to EMQX...");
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
  client.subscribe("esp32/commands");
}

void loop() {
  client.loop();
  
  // Read sensors and publish
  float smokeValue = analogRead(A0) * (5.0 / 1023.0) * 100;  // Example
  float tempValue = 25.5;  // Example from MPU6050
  float trashLevel = 30.0;  // Example from HC-SR04
  
  // Publish sensor data
  client.publish("esp32/mq135", String(smokeValue).c_str());
  client.publish("esp32/temperature", String(tempValue).c_str());
  client.publish("esp32/trash_level", String(trashLevel).c_str());
  
  delay(1000);
}
```

## Step 5: Test the Connection

### Test from your computer:

```bash
# Subscribe to all topics
mosquitto_sub -h xxxxx.emqx.cloud -p 1883 \
  -u your-username -P your-password \
  -t "#" -v

# In another terminal, publish test data
mosquitto_pub -h xxxxx.emqx.cloud -p 1883 \
  -u your-username -P your-password \
  -t "esp32/mq135" -m "120"
```

### Test from ESP32:

1. Upload the code to ESP32
2. Open Serial Monitor (115200 baud)
3. Check if ESP32 connects to WiFi and EMQX
4. Verify data appears in your dashboard

## Step 6: Monitor in EMQX Dashboard

1. Go to your EMQX Cloud deployment dashboard
2. Click "Monitoring" to see:
   - Active connections
   - Message throughput
   - Topic subscriptions
   - Client details

## Troubleshooting

### Connection Issues:

1. **Check credentials**: Verify username and password are correct
2. **Check deployment status**: Ensure deployment is running
3. **Check firewall**: Make sure port 1883 is not blocked
4. **Check network**: ESP32 must have internet access

### Authentication Errors:

- Verify username and password in EMQX dashboard
- Check if authentication is enabled in deployment settings
- Ensure credentials are correctly set in `.env.local`

### Port Issues:

- **Port 1883**: Unencrypted MQTT (use `mqtt://`)
- **Port 8883**: TLS encrypted (use `mqtts://`)
- For ESP32, port 1883 is recommended (simpler, no TLS)

## Free Tier Limits

- **1,000,000 messages/month**
- **1,000 connections**
- **10GB data transfer/month**

## Security Note

⚠️ **Port 1883 is unencrypted** - Data is sent in plain text. For production:
- Use port 8883 (TLS) with certificates
- Or use port 1883 only on trusted networks
- Consider VPN for additional security

## Next Steps

1. Update your `.env.local` with EMQX credentials
2. Restart your Next.js server
3. Update ESP32 code with EMQX connection details
4. Test the connection
5. Monitor in EMQX dashboard

For more information, visit: https://docs.emqx.com/en/cloud/latest/

