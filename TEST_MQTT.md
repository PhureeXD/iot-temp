# Testing MQTT Data - Quick Commands

Quick commands to send mock sensor data for testing your IoT dashboard.

## Quick Test Commands

### For Local MQTT Broker (localhost)

```bash
# Send single test values
mosquitto_pub -h localhost -t "esp32/temperature" -m "28.5"
mosquitto_pub -h localhost -t "esp32/mq2" -m "120"
mosquitto_pub -h localhost -t "esp32/trash_level" -m "30"
mosquitto_pub -h localhost -t "raspi/lux" -m "450"
mosquitto_pub -h localhost -t "raspi/pir" -m "1"
```

### For HiveMQ Cloud

```bash
# Replace with your actual broker URL and credentials
BROKER="561d209dad19449fbd2e18424bfae927.s1.eu.hivemq.cloud"
USERNAME="iot-server"
PASSWORD="123456aB"

# Send test data
mosquitto_pub -h $BROKER -p 8883 \
  -u $USERNAME -P $PASSWORD \
  --cafile /opt/homebrew/etc/ca-certificates/cert.pem \
  -t "esp32/temperature" -m "28.5"

mosquitto_pub -h $BROKER -p 8883 \
  -u $USERNAME -P $PASSWORD \
  --cafile /opt/homebrew/etc/ca-certificates/cert.pem \
  -t "esp32/mq2" -m "120"

mosquitto_pub -h $BROKER -p 8883 \
  -u $USERNAME -P $PASSWORD \
  --cafile /opt/homebrew/etc/ca-certificates/cert.pem \
  -t "esp32/trash_level" -m "30"

mosquitto_pub -h $BROKER -p 8883 \
  -u $USERNAME -P $PASSWORD \
  --cafile /opt/homebrew/etc/ca-certificates/cert.pem \
  -t "raspi/lux" -m "450"

mosquitto_pub -h $BROKER -p 8883 \
  -u $USERNAME -P $PASSWORD \
  --cafile /opt/homebrew/etc/ca-certificates/cert.pem \
  -t "raspi/pir" -m "1"
```

## Using the Test Script

A test script is provided for easier testing:

```bash
# For local broker
./test-mqtt-data.sh localhost

# For HiveMQ Cloud
./test-mqtt-data.sh 561d209dad19449fbd2e18424bfae927.s1.eu.hivemq.cloud 8883 iot-server 123456aB
```

## Simulate Real-time Data Stream

### Option 1: Using the test script (recommended)

```bash
./test-mqtt-data.sh localhost
# Or for HiveMQ:
./test-mqtt-data.sh your-broker-url 8883 username password
```

### Option 2: Manual loop

```bash
# Local broker - sends data every 2 seconds
while true; do
  mosquitto_pub -h localhost -t "esp32/temperature" -m "$(echo "scale=1; 28 + $RANDOM % 50 / 10" | bc)"
  mosquitto_pub -h localhost -t "esp32/mq2" -m "$(echo "$RANDOM % 200 + 80" | bc)"
  mosquitto_pub -h localhost -t "esp32/trash_level" -m "$(echo "$RANDOM % 40 + 10" | bc)"
  mosquitto_pub -h localhost -t "raspi/lux" -m "$(echo "$RANDOM % 500 + 200" | bc)"
  mosquitto_pub -h localhost -t "raspi/pir" -m "$(echo "$RANDOM % 2" | bc)"
  sleep 2
done
```

### Option 3: One-liner for all sensors

```bash
# Local - sends all sensors at once
mosquitto_pub -h localhost -t "esp32/temperature" -m "28.5" && \
mosquitto_pub -h localhost -t "esp32/mq2" -m "120" && \
mosquitto_pub -h localhost -t "esp32/trash_level" -m "30" && \
mosquitto_pub -h localhost -t "raspi/lux" -m "450" && \
mosquitto_pub -h localhost -t "raspi/pir" -m "1" && \
echo "✅ All data sent!"
```

## Test Scenarios

### Test 1: Normal Operation
```bash
mosquitto_pub -h localhost -t "esp32/temperature" -m "25.0"
mosquitto_pub -h localhost -t "esp32/mq2" -m "90"
mosquitto_pub -h localhost -t "esp32/trash_level" -m "40"
mosquitto_pub -h localhost -t "raspi/lux" -m "500"
mosquitto_pub -h localhost -t "raspi/pir" -m "0"
```

### Test 2: Alert Conditions
```bash
# High temperature
mosquitto_pub -h localhost -t "esp32/temperature" -m "38.0"

# High smoke
mosquitto_pub -h localhost -t "esp32/mq2" -m "180"

# Trash full (low distance)
mosquitto_pub -h localhost -t "esp32/trash_level" -m "15"

# Hand detected (low lux)
mosquitto_pub -h localhost -t "raspi/lux" -m "200"

# Motion detected
mosquitto_pub -h localhost -t "raspi/pir" -m "1"
```

### Test 3: Rapid Changes
```bash
# Simulate rapid sensor changes
for i in {1..5}; do
  mosquitto_pub -h localhost -t "esp32/temperature" -m "$(echo "scale=1; 20 + $i * 2" | bc)"
  mosquitto_pub -h localhost -t "esp32/trash_level" -m "$(echo "50 - $i * 5" | bc)"
  sleep 1
done
```

## Verify Data Reception

1. **Check Next.js server logs** for:
   ```
   MQTT connected
   Subscribed to topics: esp32/mq2, esp32/temperature, ...
   ```

2. **Check dashboard** at http://localhost:3000
   - Sensor values should update in real-time
   - Charts should show historical data

3. **Check InfluxDB** (if configured):
   - Cloud: Go to Data Explorer
   - Local: http://localhost:8086 → Data Explorer
   - Query: `from(bucket: "iot-sensors") |> range(start: -1h)`

## Troubleshooting

### "Connection refused"
- Check if MQTT broker is running
- Verify broker URL and port
- Check firewall settings

### "Not authorized" (HiveMQ)
- Verify username and password
- Check credentials in `.env.local`
- Ensure token hasn't expired

### Data not appearing in dashboard
- Check Next.js server is running
- Verify MQTT connection in server logs
- Check browser console for errors
- Verify topics match exactly (case-sensitive)

## Quick Reference

**Topics:**
- `esp32/temperature` - Temperature in °C
- `esp32/mq2` - Smoke in ppm
- `esp32/trash_level` - Distance in cm
- `raspi/lux` - Light in lx
- `raspi/pir` - Motion (0 or 1)

**Typical Ranges:**
- Temperature: 20-40°C
- Smoke: 50-200 ppm
- Trash level: 10-50 cm
- Lux: 100-800 lx
- PIR: 0 (no motion) or 1 (motion)

