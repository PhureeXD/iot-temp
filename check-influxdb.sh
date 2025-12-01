#!/bin/bash

# Script to check InfluxDB connection and data

echo "🔍 Checking InfluxDB Configuration..."
echo ""

# Load environment variables (skip comments and empty lines, strip inline comments)
if [ -f .env.local ]; then
    # Read .env.local, remove comments (both full-line and inline), and export
    while IFS= read -r line || [ -n "$line" ]; do
        # Skip empty lines and lines starting with #
        [[ -z "$line" || "$line" =~ ^[[:space:]]*# ]] && continue
        # Remove inline comments (everything after #)
        line="${line%%#*}"
        # Trim whitespace
        line=$(echo "$line" | xargs)
        # Export if it contains =
        [[ "$line" == *"="* ]] && export "$line"
    done < .env.local
fi

INFLUX_URL="${INFLUX_URL:-http://localhost:8086}"
INFLUX_TOKEN="${INFLUX_TOKEN:-}"
INFLUX_ORG="${INFLUX_ORG:-my-org}"
INFLUX_BUCKET="${INFLUX_BUCKET:-iot-sensors}"

echo "Configuration:"
echo "  URL: $INFLUX_URL"
echo "  Org: $INFLUX_ORG"
echo "  Bucket: $INFLUX_BUCKET"
echo "  Token: ${INFLUX_TOKEN:0:10}..." 
echo ""

if [ -z "$INFLUX_TOKEN" ]; then
    echo "❌ INFLUX_TOKEN not set in .env.local"
    echo ""
    echo "Please add InfluxDB configuration to .env.local:"
    echo "  INFLUX_URL=http://localhost:8086"
    echo "  INFLUX_TOKEN=your-token"
    echo "  INFLUX_ORG=your-org"
    echo "  INFLUX_BUCKET=iot-sensors"
    exit 1
fi

# Check if InfluxDB CLI is installed
if command -v influx &> /dev/null; then
    echo "✅ InfluxDB CLI found"
    echo ""
    echo "Querying recent data..."
    echo ""
    
    # Query recent data
    influx query "
        from(bucket: \"$INFLUX_BUCKET\")
          |> range(start: -1h)
          |> filter(fn: (r) => r[\"_measurement\"] == \"sensor_data\")
          |> limit(n: 10)
    " --host "$INFLUX_URL" --token "$INFLUX_TOKEN" --org "$INFLUX_ORG" 2>/dev/null
    
    if [ $? -eq 0 ]; then
        echo ""
        echo "✅ Successfully queried InfluxDB!"
    else
        echo "❌ Failed to query InfluxDB"
        echo "Check your connection settings and token permissions"
    fi
else
    echo "⚠️  InfluxDB CLI not installed"
    echo ""
    echo "Install it with:"
    echo "  macOS: brew install influxdb-cli"
    echo "  Or use the web UI at: $INFLUX_URL"
fi

echo ""
echo "📊 To view data in web UI:"
if [[ "$INFLUX_URL" == *"cloud2.influxdata.com"* ]]; then
    echo "  Go to: https://cloud2.influxdata.com"
    echo "  Navigate to: Data Explorer"
else
    echo "  Go to: $INFLUX_URL"
    echo "  Navigate to: Data Explorer"
fi

