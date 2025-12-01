# MQTT Broker Setup Guide

This guide covers different methods to set up an MQTT broker for the Smart Trash Bin Dashboard.

## Option 1: Local MQTT Broker (Recommended for Development)

### Using Docker (Easiest)

1. **Install Docker** (if not already installed):

   - macOS: Download from [docker.com](https://www.docker.com/products/docker-desktop)
   - Linux: `sudo apt-get install docker.io` or use your package manager
   - Windows: Download Docker Desktop

2. **Run Mosquitto MQTT Broker**:

   ```bash
   docker run -it -p 1883:1883 -p 9001:9001 eclipse-mosquitto
   ```

   This starts Mosquitto with:

   - Port 1883: Standard MQTT port
   - Port 9001: WebSocket port (for browser clients)

3. **Verify it's running**:

   ```bash
   # In another terminal, test the connection
   docker ps | grep mosquitto
   ```

4. **Configure your Next.js app**:
   Create `.env.local` in the project root:
   ```env
   MQTT_BROKER_URL=mqtt://localhost:1883
   ```

### Using Native Installation

#### macOS (using Homebrew)

```bash
# Install Mosquitto
brew install mosquitto

# Start Mosquitto service
brew services start mosquitto

# Or run manually
mosquitto -c /opt/homebrew/etc/mosquitto/mosquitto.conf
```

#### Linux (Ubuntu/Debian)

```bash
# Install Mosquitto
sudo apt-get update
sudo apt-get install mosquitto mosquitto-clients

# Start Mosquitto service
sudo systemctl start mosquitto
sudo systemctl enable mosquitto  # Enable on boot

# Check status
sudo systemctl status mosquitto
```

#### Windows

1. Download Mosquitto from: https://mosquitto.org/download/
2. Install the MSI package
3. Mosquitto will run as a Windows service automatically
4. Or run manually: `mosquitto.exe -c mosquitto.conf`

### Test Your MQTT Broker

1. **Subscribe to a topic** (in one terminal):

   ```bash
   # macOS/Linux
   mosquitto_sub -h localhost -t "test/topic"

   # Or using Docker
   docker exec -it <container-id> mosquitto_sub -h localhost -t "test/topic"
   ```

2. **Publish a message** (in another terminal):

   ```bash
   # macOS/Linux
   mosquitto_pub -h localhost -t "test/topic" -m "Hello MQTT!"

   # Or using Docker
   docker exec -it <container-id> mosquitto_pub -h localhost -t "test/topic" -m "Hello MQTT!"
   ```

   You should see "Hello MQTT!" appear in the subscriber terminal.

## Option 2: Cloud MQTT Brokers (Recommended for Production)

### HiveMQ Cloud (Free Tier Available)

1. **Sign up**: Go to https://www.hivemq.com/cloud/
2. **Create a cluster** (free tier available)
3. **Get connection details**:

   - Host: `your-cluster-id.s1.eu.hivemq.cloud`
   - Port: `8883` (TLS) or `8884` (WebSocket)
   - Username: Provided in dashboard
   - Password: Provided in dashboard

4. **Configure your app**:
   ```env
   MQTT_BROKER_URL=mqtts://your-cluster-id.s1.eu.hivemq.cloud:8883
   MQTT_USERNAME=your_username
   MQTT_PASSWORD=your_password
   ```

### Eclipse Mosquitto Public Broker (Testing Only)

**⚠️ Warning: Not secure, use only for testing**

```env
MQTT_BROKER_URL=mqtt://test.mosquitto.org:1883
```

### AWS IoT Core

1. Create an AWS IoT Thing
2. Download certificates
3. Configure:
   ```env
   MQTT_BROKER_URL=mqtts://your-endpoint.iot.region.amazonaws.com:8883
   # Note: AWS IoT requires certificate-based authentication
   # You'll need to modify the MQTT client code to use certificates
   ```

### Other Cloud Options

- **EMQX Cloud**: https://www.emqx.com/en/cloud
- **CloudMQTT**: https://www.cloudmqtt.com/
- **Azure IoT Hub**: https://azure.microsoft.com/en-us/services/iot-hub/

## Option 3: Raspberry Pi as MQTT Broker

If your Raspberry Pi is already part of the system, you can run the MQTT broker on it:

```bash
# On Raspberry Pi
sudo apt-get update
sudo apt-get install mosquitto mosquitto-clients

# Start service
sudo systemctl start mosquitto
sudo systemctl enable mosquitto

# Find Raspberry Pi IP address
hostname -I
```

Then configure your Next.js app:

```env
MQTT_BROKER_URL=mqtt://raspberry-pi-ip:1883
```

## Network Requirements for Local MQTT Broker

### ⚠️ Important: Same Network Required

**Yes, if you use a local MQTT broker, all devices MUST be on the same network (same WiFi/LAN).**

### Scenario 1: MQTT Broker on Laptop

If the MQTT broker runs on your laptop:

1. **Laptop (Next.js server)**:

   - Connects to: `mqtt://localhost:1883` or `mqtt://127.0.0.1:1883`
   - `.env.local`: `MQTT_BROKER_URL=mqtt://localhost:1883`

2. **ESP32**:

   - Must connect to: `mqtt://192.168.1.XXX:1883` (your laptop's IP address)
   - Example: `mqtt://192.168.1.100:1883`
   - **Must be on same WiFi network**

3. **Raspberry Pi**:
   - Must connect to: `mqtt://192.168.1.XXX:1883` (your laptop's IP address)
   - Example: `mqtt://192.168.1.100:1883`
   - **Must be on same WiFi network**

**To find your laptop's IP address:**

```bash
# macOS/Linux
ifconfig | grep "inet " | grep -v 127.0.0.1

# Or
ipconfig getifaddr en0  # macOS WiFi
ipconfig getifaddr en1  # macOS Ethernet

# Windows
ipconfig
```

### Scenario 2: MQTT Broker on Raspberry Pi

If the MQTT broker runs on Raspberry Pi:

1. **Raspberry Pi**:

   - Connects to: `mqtt://localhost:1883`
   - Broker runs on Pi

2. **ESP32**:

   - Connects to: `mqtt://192.168.1.XXX:1883` (Pi's IP address)
   - **Must be on same WiFi network**

3. **Laptop (Next.js server)**:
   - Connects to: `mqtt://192.168.1.XXX:1883` (Pi's IP address)
   - `.env.local`: `MQTT_BROKER_URL=mqtt://192.168.1.50:1883` (example)
   - **Must be on same WiFi network**

### Scenario 3: Cloud MQTT Broker (Different Networks OK)

If you use a cloud MQTT broker (HiveMQ, AWS IoT, etc.):

- ✅ **ESP32, Raspberry Pi, and Laptop can be on DIFFERENT networks**
- ✅ All devices just need internet connection
- ✅ Connect to cloud broker's public URL
- Example: `mqtts://your-cluster.hivemq.cloud:8883`

### Network Setup Checklist

For local broker setup:

- [ ] All devices connected to same WiFi network
- [ ] Laptop firewall allows port 1883 (if broker on laptop)
- [ ] Router doesn't block device-to-device communication
- [ ] Know the broker's IP address
- [ ] ESP32 code uses broker's IP (not `localhost`)
- [ ] Raspberry Pi code uses broker's IP (not `localhost`)

### Finding Device IP Addresses

**On Laptop (macOS):**

```bash
ifconfig | grep "inet " | grep -v 127.0.0.1
# Look for something like: inet 192.168.1.100
```

**On Raspberry Pi:**

```bash
hostname -I
# Or
ifconfig | grep "inet "
```

**On ESP32 (Arduino code):**

```cpp
Serial.print("IP address: ");
Serial.println(WiFi.localIP());
```

### Testing Network Connectivity

Before configuring MQTT, test if devices can reach each other:

**From laptop, ping Raspberry Pi:**

```bash
ping 192.168.1.50  # Replace with Pi's IP
```

**From laptop, ping ESP32:**

```bash
ping 192.168.1.51  # Replace with ESP32's IP
```

If ping fails, devices are not on the same network or firewall is blocking.

## Configuration for Your Next.js App

1. **Create `.env.local` file** in the project root:

   ```env
   # For local broker
   MQTT_BROKER_URL=mqtt://localhost:1883

   # For remote broker with authentication
   # MQTT_BROKER_URL=mqtts://your-broker.com:8883
   # MQTT_USERNAME=your_username
   # MQTT_PASSWORD=your_password
   ```

2. **Restart your Next.js dev server**:

   ```bash
   pnpm dev
   ```

3. **Check server logs** for MQTT connection status:
   ```
   MQTT connected
   Subscribed to topics: esp32/mq2, esp32/temperature, ...
   ```

## Testing with Your ESP32 and Raspberry Pi

### ESP32 Topics

Publish to these topics from your ESP32:

```cpp
// Example Arduino/ESP32 code
client.publish("esp32/mq2", String(smokeValue).c_str());
client.publish("esp32/temperature", String(tempValue).c_str());
client.publish("esp32/trash_level", String(distanceValue).c_str());
```

### Raspberry Pi Topics

Publish to these topics from your Raspberry Pi:

```python
# Example Python code
import paho.mqtt.client as mqtt

client = mqtt.Client()
client.connect("broker-ip", 1883, 60)
client.publish("raspi/lux", str(lux_value))
client.publish("raspi/pir", str(pir_value))  # 0 or 1
```

### Manual Testing

You can manually publish test data to verify the dashboard:

```bash
# Test ESP32 sensors
mosquitto_pub -h localhost -t "esp32/temperature" -m "28.5"
mosquitto_pub -h localhost -t "esp32/mq2" -m "120"
mosquitto_pub -h localhost -t "esp32/trash_level" -m "30"

# Test Raspberry Pi sensors
mosquitto_pub -h localhost -t "raspi/lux" -m "450"
mosquitto_pub -h localhost -t "raspi/pir" -m "1"
```

## Troubleshooting

### Connection Issues

1. **Check if broker is running**:

   ```bash
   # Docker
   docker ps | grep mosquitto

   # Linux service
   sudo systemctl status mosquitto

   # macOS
   brew services list | grep mosquitto
   ```

2. **Check firewall**:

   - Ensure port 1883 is open
   - For remote connections, check network firewall rules

3. **Check broker logs**:

   ```bash
   # Docker
   docker logs <container-id>

   # Linux
   sudo journalctl -u mosquitto -f
   ```

### Authentication Issues

If using authentication, ensure:

- Username and password are correct
- Broker is configured to allow your credentials
- For Mosquitto, you may need to create a password file

### Network Issues

- **Localhost**: Use `mqtt://localhost:1883` or `mqtt://127.0.0.1:1883`
- **Local Network**: Use `mqtt://192.168.x.x:1883` (your broker's IP)
- **Remote**: Use `mqtts://` for secure connections (TLS)

## Security Considerations

For production:

1. **Use TLS/SSL**: Change `mqtt://` to `mqtts://` and use port 8883
2. **Enable Authentication**: Set username and password
3. **Use Strong Passwords**: Generate secure passwords
4. **Restrict Access**: Configure firewall rules
5. **Use VPN**: For remote access, consider VPN instead of exposing broker

## Next Steps

Once your MQTT broker is running:

1. Configure `.env.local` with your broker URL
2. Start your Next.js app: `pnpm dev`
3. Verify connection in server logs
4. Publish test data to MQTT topics
5. Check the dashboard at http://localhost:3000

Your dashboard should now display real-time sensor data!
