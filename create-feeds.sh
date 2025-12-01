#!/bin/bash

# Script to create Adafruit IO feeds via API
# Requires: curl and jq (optional)

# Read credentials from .env.local
if [ -f .env.local ]; then
    USERNAME=$(grep "^MQTT_USERNAME=" .env.local | cut -d '=' -f2 | tr -d '"' | tr -d "'" | xargs)
    API_KEY=$(grep "^MQTT_PASSWORD=" .env.local | cut -d '=' -f2 | tr -d '"' | tr -d "'" | xargs)
else
    echo "❌ .env.local not found!"
    echo "Please set MQTT_USERNAME and MQTT_PASSWORD in .env.local"
    exit 1
fi

if [ -z "$USERNAME" ] || [ -z "$API_KEY" ]; then
    echo "❌ Missing credentials in .env.local"
    exit 1
fi

echo "🔧 Creating Adafruit IO feeds for user: $USERNAME"
echo ""

# Feeds to create
FEEDS=(
    "esp32-mq135"
    "esp32-temperature"
    "esp32-trash-level"
    "raspi-lux"
    "raspi-pir"
)

API_URL="https://io.adafruit.com/api/v2/$USERNAME/feeds"

for feed in "${FEEDS[@]}"; do
    echo -n "Creating feed: $feed ... "
    
    response=$(curl -s -w "\n%{http_code}" -X POST "$API_URL" \
        -H "X-AIO-Key: $API_KEY" \
        -H "Content-Type: application/json" \
        -d "{\"name\": \"$feed\"}")
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" = "201" ]; then
        echo "✅ Created"
    elif [ "$http_code" = "200" ] || echo "$body" | grep -q "already exists"; then
        echo "✅ Already exists"
    else
        echo "❌ Failed (HTTP $http_code)"
        echo "   Response: $body"
    fi
done

echo ""
echo "✅ Done! Now you can run: ./send-test-data.sh"

