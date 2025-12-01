#!/bin/bash

echo "🔍 Debugging History Data Issue"
echo ""

echo "1. Testing API endpoint..."
echo "   GET /api/sensors/history?limit=5"
echo ""

RESPONSE=$(curl -s http://localhost:3000/api/sensors/history?limit=5 2>&1)

if [ $? -eq 0 ]; then
    echo "✅ API responded"
    echo ""
    echo "Response:"
    echo "$RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$RESPONSE"
    echo ""
    
    # Count records
    COUNT=$(echo "$RESPONSE" | python3 -c "import sys, json; data=json.load(sys.stdin); print(len(data) if isinstance(data, list) else 0)" 2>/dev/null || echo "0")
    
    if [ "$COUNT" = "0" ]; then
        echo "❌ No records returned"
        echo ""
        echo "Possible issues:"
        echo "  - InfluxDB has no data (check if data is being written)"
        echo "  - InfluxDB query is failing (check server logs)"
        echo "  - Token/bucket permissions issue"
    else
        echo "✅ Found $COUNT records"
    fi
else
    echo "❌ API request failed"
    echo "   Make sure Next.js server is running: pnpm dev"
fi

echo ""
echo "2. Check server logs for:"
echo "   - 'InfluxDB initialized'"
echo "   - 'Data written to InfluxDB'"
echo "   - 'InfluxDB query returned X records'"
echo "   - Any error messages"
echo ""
echo "3. To send test data:"
echo "   ./send-test-data.sh"
echo ""
echo "4. Check InfluxDB Cloud directly:"
echo "   https://cloud2.influxdata.com → Data Explorer"

