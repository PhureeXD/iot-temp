#!/bin/bash

# Quick test script for HiveMQ Cloud
# Reads credentials from .env.local or uses command line arguments

# HiveMQ Cloud Configuration
BROKER=""  # Will be extracted from .env.local
PORT="8883"  # Port 8883 (TLS) for HiveMQ Cloud

# Try to read from .env.local first
if [ -f .env.local ]; then
    # Extract broker URL and credentials from .env.local
    BROKER_URL=$(grep "^MQTT_BROKER_URL=" .env.local | cut -d '=' -f2 | tr -d '"' | tr -d "'" | xargs)
    USERNAME=$(grep "^MQTT_USERNAME=" .env.local | cut -d '=' -f2 | tr -d '"' | tr -d "'" | xargs)
    PASSWORD=$(grep "^MQTT_PASSWORD=" .env.local | cut -d '=' -f2 | tr -d '"' | tr -d "'" | xargs)
    
    # Extract hostname from URL (remove mqtts:// or mqtt:// and port)
    if [[ "$BROKER_URL" == *"://"* ]]; then
        BROKER=$(echo "$BROKER_URL" | sed -E 's|^[^/]*//||' | sed -E 's|:[0-9]+$||')
        PORT=$(echo "$BROKER_URL" | grep -oE ':[0-9]+$' | sed 's/://')
    else
        BROKER="$BROKER_URL"
    fi
fi

# Allow override via command line arguments
if [ -n "$1" ]; then
    BROKER="$1"
fi
if [ -n "$2" ]; then
    USERNAME="$2"
fi
if [ -n "$3" ]; then
    PASSWORD="$3"
fi

# Validate credentials
if [ -z "$BROKER" ] || [ -z "$USERNAME" ] || [ -z "$PASSWORD" ]; then
    echo "❌ Error: MQTT credentials not set!"
    echo ""
    echo "Usage:"
    echo "  ./send-test-data.sh [broker] [username] [password]"
    echo ""
    echo "Or set in .env.local:"
    echo "  MQTT_BROKER_URL=mqtts://your-cluster-id.s1.eu.hivemq.cloud:8883"
    echo "  MQTT_USERNAME=your-username"
    echo "  MQTT_PASSWORD=your-password"
    echo ""
    echo "Example:"
    echo "  ./send-test-data.sh abc123.s1.eu.hivemq.cloud iot-user MyPassword123"
    exit 1
fi

echo "🚀 Sending test data to HiveMQ Cloud..."
echo "   Broker: $BROKER:$PORT"
echo "   Username: $USERNAME"
echo ""

# Function to publish
pub() {
    local topic=$1
    local value=$2
    
    # Suppress stderr and check exit code
    mosquitto_pub -h "$BROKER" -p "$PORT" \
        -u "$USERNAME" -P "$PASSWORD" \
        --cafile /opt/homebrew/etc/ca-certificates/cert.pem \
        -t "$topic" -m "$value" 2>/dev/null
    
    # Check if command succeeded
    if [ $? -eq 0 ]; then
        echo "✅ $topic = $value"
    else
        echo "❌ Failed: $topic"
    fi
}

# Send all sensor data
pub "esp32/temperature" "28.5"
pub "esp32/mq135" "120"
pub "esp32/trash_level" "30"
pub "raspi/lux" "450"
pub "raspi/pir" "1"

echo ""
echo "✅ Test data sent! Check your dashboard at http://localhost:3000"
echo ""
echo "💡 To monitor incoming messages, run:"
echo "   mosquitto_sub -h $BROKER -p $PORT -u $USERNAME -P $PASSWORD --cafile /opt/homebrew/etc/ca-certificates/cert.pem -t '#' -v"
