#!/bin/bash

# Test script to send mock IoT sensor data via MQTT
# Usage: ./test-mqtt-data.sh [broker-url] [username] [password]

# Default values (can be overridden by command line args)
BROKER="${1:-localhost}"
PORT="${2:-1883}"
USERNAME="${3:-}"
PASSWORD="${4:-}"

# Check if using HiveMQ Cloud (mqtts://) or local (mqtt://)
if [[ "$BROKER" == *"hivemq.cloud"* ]] || [[ "$BROKER" == mqtts://* ]]; then
    # HiveMQ Cloud - use TLS
    PROTOCOL="mqtts://"
    PORT="8883"
    TLS_FLAGS="--cafile /opt/homebrew/etc/ca-certificates/cert.pem"
    AUTH_FLAGS=""
    if [ -n "$USERNAME" ]; then
        AUTH_FLAGS="-u $USERNAME"
    fi
    if [ -n "$PASSWORD" ]; then
        AUTH_FLAGS="$AUTH_FLAGS -P $PASSWORD"
    fi
else
    # Local broker
    PROTOCOL="mqtt://"
    PORT="1883"
    TLS_FLAGS=""
    AUTH_FLAGS=""
    if [ -n "$USERNAME" ]; then
        AUTH_FLAGS="-u $USERNAME"
    fi
    if [ -n "$PASSWORD" ]; then
        AUTH_FLAGS="$AUTH_FLAGS -P $PASSWORD"
    fi
fi

echo "🚀 Sending mock sensor data to MQTT broker..."
echo "Broker: $PROTOCOL$BROKER:$PORT"
echo ""

# Function to publish data
publish() {
    local topic=$1
    local value=$2
    local description=$3
    
    echo "📤 Publishing to $topic: $value ($description)"
    
    if [ -n "$TLS_FLAGS" ]; then
        mosquitto_pub -h "$BROKER" -p "$PORT" $AUTH_FLAGS $TLS_FLAGS -t "$topic" -m "$value" 2>/dev/null
    else
        mosquitto_pub -h "$BROKER" -p "$PORT" $AUTH_FLAGS -t "$topic" -m "$value" 2>/dev/null
    fi
    
    if [ $? -eq 0 ]; then
        echo "   ✅ Success"
    else
        echo "   ❌ Failed"
    fi
    sleep 0.5
}

# Send initial test data
echo "=== Initial Test Data ==="
publish "esp32/temperature" "28.5" "Temperature (°C)"
publish "esp32/mq2" "120" "Smoke sensor (ppm)"
publish "esp32/trash_level" "30" "Trash level (cm)"
publish "raspi/lux" "450" "Light intensity (lx)"
publish "raspi/pir" "1" "Motion detected"

echo ""
echo "=== Simulating Real-time Data (10 samples) ==="
echo "Press Ctrl+C to stop"
echo ""

# Simulate real-time data
for i in {1..10}; do
    echo "--- Sample $i ---"
    
    # Vary the values to simulate real sensor readings
    temp=$(echo "scale=1; 28 + ($RANDOM % 100) / 10" | bc)
    smoke=$(echo "$RANDOM % 200 + 80" | bc)
    trash=$(echo "$RANDOM % 40 + 10" | bc)
    lux=$(echo "$RANDOM % 500 + 200" | bc)
    pir=$(echo "$RANDOM % 2" | bc)
    
    publish "esp32/temperature" "$temp" "Temperature"
    publish "esp32/mq2" "$smoke" "Smoke"
    publish "esp32/trash_level" "$trash" "Trash level"
    publish "raspi/lux" "$lux" "Lux"
    publish "raspi/pir" "$pir" "Motion"
    
    echo ""
    sleep 2
done

echo "✅ Test complete!"

