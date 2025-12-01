# HiveMQ Cloud Setup Guide

This guide will help you set up HiveMQ Cloud as your MQTT broker for the Smart Trash Bin Dashboard.

## Step 1: Create HiveMQ Cloud Account

1. **Sign up for HiveMQ Cloud**:

   - Go to https://www.hivemq.com/cloud/
   - Click "Start Free" or "Sign Up"
   - Create an account (free tier available)

2. **Create a Cluster**:
   - After logging in, click "Create Cluster"
   - Choose a cluster name (e.g., "smart-trash-bin")
   - Select a region closest to you
   - Choose the **Free Tier** (or paid tier if needed)
   - Click "Create Cluster"

## Step 2: Get Connection Details

Once your cluster is created:

1. **Find your cluster endpoint**:

   - In the cluster dashboard, you'll see your cluster URL
   - Format: `your-cluster-id.s1.eu.hivemq.cloud` (or similar)
   - Note the region (e.g., `eu`, `us`, `ap`)

2. **Create Credentials**:

   - Go to "Access Management" → "Credentials"
   - Click "Create Credential"
   - Enter a username (e.g., `iot-user`)
   - Enter a password (save this securely!)
   - Click "Create"

3. **Note the connection details**:
   - **Host**: `your-cluster-id.s1.eu.hivemq.cloud`
   - **Port**: `8883` (TLS/SSL) or `8884` (WebSocket)
   - **Username**: The username you created
   - **Password**: The password you created

## Step 3: Configure Your Next.js App

1. **Update `.env.local` file**:

   ```env
   # HiveMQ Cloud Configuration
   MQTT_BROKER_URL=mqtts://your-cluster-id.s1.eu.hivemq.cloud:8883
   MQTT_USERNAME=your-username
   MQTT_PASSWORD=your-password
   ```

   **Important**:

   - Use `mqtts://` (not `mqtt://`) for secure TLS connection
   - Port `8883` is for MQTT over TLS
   - Replace `your-cluster-id.s1.eu.hivemq.cloud` with your actual cluster URL
   - Replace `your-username` and `your-password` with your credentials

2. **Example**:
   ```env
   MQTT_BROKER_URL=mqtts://abc123def456.s1.eu.hivemq.cloud:8883
   MQTT_USERNAME=iot-user
   MQTT_PASSWORD=MySecurePassword123!
   ```

## Step 4: Configure ESP32

Update your ESP32 Arduino code to connect to HiveMQ Cloud:

```cpp
#include <WiFi.h>
#include <PubSubClient.h>

// WiFi credentials
const char* ssid = "YourWiFi";
const char* password = "YourWiFiPassword";

// HiveMQ Cloud credentials
const char* mqtt_server = "your-cluster-id.s1.eu.hivemq.cloud";
const int mqtt_port = 8883;
const char* mqtt_user = "your-username";
const char* mqtt_pass = "your-password";

// For TLS, you'll need WiFiClientSecure
#include <WiFiClientSecure.h>
WiFiClientSecure espClient;
PubSubClient client(espClient);

void setup() {
  Serial.begin(115200);

  // Connect to WiFi
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("WiFi connected");

  // Set root CA certificate (optional but recommended)
  // espClient.setCACert(root_ca);

  // Connect to MQTT broker
  client.setServer(mqtt_server, mqtt_port);

  // Set callback
  client.setCallback(callback);

  // Connect with credentials
  while (!client.connected()) {
    if (client.connect("ESP32Client", mqtt_user, mqtt_pass)) {
      Serial.println("Connected to HiveMQ Cloud");
    } else {
      Serial.print("Failed, rc=");
      Serial.print(client.state());
      Serial.println(" retrying in 5 seconds");
      delay(5000);
    }
  }

  // Subscribe to topics if needed
  // client.subscribe("esp32/commands");
}

void loop() {
  if (!client.connected()) {
    reconnect();
  }
  client.loop();

  // Publish sensor data
  float temperature = readTemperature();
  client.publish("esp32/temperature", String(temperature).c_str());

  float smoke = readSmoke();
  client.publish("esp32/mq2", String(smoke).c_str());

  float trashLevel = readTrashLevel();
  client.publish("esp32/trash_level", String(trashLevel).c_str());

  delay(5000); // Publish every 5 seconds
}

void reconnect() {
  while (!client.connected()) {
    if (client.connect("ESP32Client", mqtt_user, mqtt_pass)) {
      Serial.println("Reconnected to HiveMQ Cloud");
    } else {
      delay(5000);
    }
  }
}
```

**Note**: For ESP32 with TLS, you may need to:

- Use `WiFiClientSecure` instead of `WiFiClient`
- Optionally set root CA certificate for verification
- Some ESP32 libraries may require additional TLS configuration

## Step 5: Configure Raspberry Pi

Update your Raspberry Pi Python code:

```python
import paho.mqtt.client as mqtt
import ssl

# HiveMQ Cloud configuration
BROKER = "your-cluster-id.s1.eu.hivemq.cloud"
PORT = 8883
USERNAME = "your-username"
PASSWORD = "your-password"

# Create MQTT client
client = mqtt.Client(client_id="RaspberryPi")

# Set credentials
client.username_pw_set(USERNAME, PASSWORD)

# Enable TLS
client.tls_set()  # Uses system CA certificates

# Connect callback
def on_connect(client, userdata, flags, rc):
    if rc == 0:
        print("Connected to HiveMQ Cloud")
    else:
        print(f"Connection failed with code {rc}")

# Message callback
def on_message(client, userdata, msg):
    print(f"Received: {msg.topic} = {msg.payload.decode()}")

client.on_connect = on_connect
client.on_message = on_message

# Connect to broker
client.connect(BROKER, PORT, 60)

# Start loop
client.loop_start()

# Publish sensor data
import time
while True:
    lux_value = read_lux_sensor()
    client.publish("raspi/lux", str(lux_value))

    pir_value = read_pir_sensor()
    client.publish("raspi/pir", str(pir_value))

    time.sleep(5)  # Publish every 5 seconds
```

## Step 6: Test the Connection

1. **Start your Next.js app**:

   ```bash
   pnpm dev
   ```

2. **Check server logs** for connection status:

   ```
   Connecting to MQTT broker: mqtts://your-cluster-id.s1.eu.hivemq.cloud:8883
   MQTT connected
   Subscribed to topics: esp32/mq2, esp32/temperature, esp32/trash_level, raspi/lux, raspi/pir
   ```

3. **Test publishing from command line** (using mosquitto_pub):

   ```bash
   mosquitto_pub \
     -h your-cluster-id.s1.eu.hivemq.cloud \
     -p 8883 \
     -u your-username \
     -P your-password \
     --cafile /etc/ssl/certs/ca-certificates.crt \
     -t "esp32/temperature" \
     -m "28.5"
   ```

   **macOS**: You may need to specify the CA certificate path:

   ```bash
   mosquitto_pub \
     -h your-cluster-id.s1.eu.hivemq.cloud \
     -p 8883 \
     -u your-username \
     -P your-password \
     --cafile /opt/homebrew/etc/ca-certificates/cert.pem \
     -t "esp32/temperature" \
     -m "28.5"
   ```

## Step 7: Verify in HiveMQ Dashboard

1. **Go to HiveMQ Cloud Dashboard**
2. **Check "Clients" tab**: You should see your connected devices
3. **Check "Topics" tab**: You should see the topics being used
4. **Check "Messages" tab**: You should see message traffic

## Troubleshooting

### Connection Issues

1. **"Connection refused"**:

   - Check if you're using `mqtts://` (not `mqtt://`)
   - Verify port is `8883` (TLS) not `1883`
   - Check firewall allows outbound connections on port 8883

2. **"Authentication failed"**:

   - Double-check username and password
   - Ensure credentials are correctly set in `.env.local`
   - Verify credentials in HiveMQ dashboard

3. **"Certificate verification failed"**:

   - For development, you can temporarily set `rejectUnauthorized: false` in `lib/mqtt.ts`
   - For production, ensure proper CA certificates are configured

4. **ESP32 connection issues**:
   - Ensure ESP32 has internet connectivity
   - Check WiFi credentials
   - Verify TLS library is properly configured
   - Some ESP32 boards may need additional TLS configuration

### Security Notes

- **Never commit `.env.local`** to version control (already in `.gitignore`)
- **Use strong passwords** for MQTT credentials
- **Enable TLS** (always use `mqtts://`)
- **Rotate credentials** periodically
- **Monitor usage** in HiveMQ dashboard

## Free Tier Limits

HiveMQ Cloud Free Tier typically includes:

- Limited connections (usually 2-5 concurrent connections)
- Limited message throughput
- Basic features

Check HiveMQ Cloud documentation for current free tier limits.

## Next Steps

Once configured:

1. ✅ All devices can be on different networks
2. ✅ All devices just need internet connection
3. ✅ Data is encrypted in transit (TLS)
4. ✅ Centralized monitoring via HiveMQ dashboard
5. ✅ Scalable for production use

Your Smart Trash Bin Dashboard is now using cloud MQTT! 🎉
