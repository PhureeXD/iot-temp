#!/bin/bash

echo "🔍 Testing InfluxDB via API..."
echo ""

# Test if Next.js server is running
if ! curl -s http://localhost:3000/api/sensors/current > /dev/null 2>&1; then
    echo "❌ Next.js server is not running!"
    echo "   Start it with: pnpm dev"
    exit 1
fi

echo "✅ Next.js server is running"
echo ""

# Get latest 10 records
echo "📊 Fetching latest 10 records from InfluxDB..."
echo ""

curl -s http://localhost:3000/api/sensors/history?limit=10 | python3 -m json.tool 2>/dev/null || \
curl -s http://localhost:3000/api/sensors/history?limit=10

echo ""
echo ""
echo "📈 To see more data, visit:"
echo "   http://localhost:3000/api/sensors/history?limit=100"
