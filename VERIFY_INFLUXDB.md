# How to Verify Data is Stored in InfluxDB

Multiple ways to check if your sensor data is being stored in InfluxDB.

## Method 1: Quick Check Script

Run the provided script:

```bash
./check-influxdb.sh
```

This will:
- Check your InfluxDB configuration
- Query recent data if InfluxDB CLI is installed
- Show connection details

## Method 2: Using InfluxDB Web UI

### For InfluxDB Cloud

1. **Go to InfluxDB Cloud Dashboard**:
   - Visit: https://cloud2.influxdata.com
   - Log in with your account

2. **Navigate to Data Explorer**:
   - Click "Data Explorer" in the left sidebar
   - Or go to: Data → Data Explorer

3. **Run a Query**:
   ```flux
   from(bucket: "iot-sensors")
     |> range(start: -1h)
     |> filter(fn: (r) => r["_measurement"] == "sensor_data")
     |> limit(n: 100)
   ```

4. **Visualize Data**:
   - Click "Submit" to run the query
   - You should see your sensor data points
   - Switch between table and graph view

### For Local InfluxDB

1. **Open InfluxDB UI**:
   - Visit: http://localhost:8086
   - Log in with your credentials

2. **Go to Data Explorer**:
   - Click "Data Explorer" in the left sidebar

3. **Run the same query** as above

## Method 3: Using InfluxDB CLI

### Install CLI (if not installed)

**macOS**:
```bash
brew install influxdb-cli
```

**Linux**:
```bash
# Download from: https://github.com/influxdata/influxdb/releases
# Or use package manager
```

### Query Data

```bash
# Set environment variables (or load from .env.local)
export INFLUX_URL="http://localhost:8086"  # or your cloud URL
export INFLUX_TOKEN="your-token"
export INFLUX_ORG="your-org"
export INFLUX_BUCKET="iot-sensors"

# Query recent data
influx query "
  from(bucket: \"iot-sensors\")
    |> range(start: -1h)
    |> filter(fn: (r) => r[\"_measurement\"] == \"sensor_data\")
    |> limit(n: 10)
" --host "$INFLUX_URL" --token "$INFLUX_TOKEN" --org "$INFLUX_ORG"
```

### Count Records

```bash
influx query "
  from(bucket: \"iot-sensors\")
    |> range(start: -24h)
    |> filter(fn: (r) => r[\"_measurement\"] == \"sensor_data\")
    |> count()
" --host "$INFLUX_URL" --token "$INFLUX_TOKEN" --org "$INFLUX_ORG"
```

## Method 4: Check Next.js Server Logs

When data is written to InfluxDB, check your Next.js server logs:

```bash
# Look for these messages:
# "InfluxDB initialized: ..."
# "Bucket: iot-sensors, Org: ..."
```

If you see errors like:
- "Error writing to InfluxDB" - Check connection/token
- "INFLUX_TOKEN not set" - Add token to .env.local

## Method 5: Test with API Endpoint

Query your Next.js API to see if data is being retrieved:

```bash
# Get latest 10 records
curl http://localhost:3000/api/sensors/history?limit=10

# Get data from last hour
curl "http://localhost:3000/api/sensors/history?startTime=$(date -v-1H +%s000)&endTime=$(date +%s000)"
```

If InfluxDB is working, you should get JSON data back.

## Method 6: Check Data Points by Sensor

### Query specific sensor:

```flux
from(bucket: "iot-sensors")
  |> range(start: -1h)
  |> filter(fn: (r) => r["_measurement"] == "sensor_data")
  |> filter(fn: (r) => r["_field"] == "esp32_temperature")
  |> limit(n: 20)
```

### Get latest value for each sensor:

```flux
from(bucket: "iot-sensors")
  |> range(start: -1h)
  |> filter(fn: (r) => r["_measurement"] == "sensor_data")
  |> group(columns: ["_field"])
  |> last()
```

## Troubleshooting

### No Data Appearing

1. **Check InfluxDB is configured**:
   ```bash
   grep INFLUX .env.local
   ```

2. **Verify token has write permissions**:
   - InfluxDB Cloud: Check token permissions in dashboard
   - Local: Verify token in InfluxDB UI

3. **Check MQTT data is being received**:
   - Look at Next.js server logs
   - Verify MQTT connection is working

4. **Test writing directly**:
   ```bash
   # Using InfluxDB CLI
   influx write \
     --bucket iot-sensors \
     --precision s \
     "sensor_data,source=test esp32_temperature=25.5 $(date +%s)"
   ```

### Connection Errors

1. **"Connection refused"**:
   - Check InfluxDB is running: `brew services list` (macOS)
   - Verify URL is correct (no trailing slash)
   - Check firewall settings

2. **"Unauthorized"**:
   - Verify token is correct
   - Check token hasn't expired
   - Ensure token has read/write permissions

3. **"Bucket not found"**:
   - Verify bucket name matches in `.env.local`
   - Check bucket exists in InfluxDB dashboard

## Quick Verification Checklist

- [ ] InfluxDB configuration in `.env.local`
- [ ] Next.js server shows "InfluxDB initialized"
- [ ] MQTT data is being received (check server logs)
- [ ] Can query InfluxDB via web UI or CLI
- [ ] `/api/sensors/history` returns data
- [ ] Dashboard shows historical charts

## Expected Data Format

Each data point in InfluxDB should have:
- **Measurement**: `sensor_data`
- **Fields**: 
  - `esp32_temperature` (float)
  - `esp32_mq2` (float)
  - `esp32_trash_level` (float)
  - `raspi_lux` (float)
  - `raspi_pir` (float)
- **Timestamp**: When the data was received

## Sample Query Results

You should see data like:

```
_time                _measurement  _field              _value
2024-01-15T10:00:00Z sensor_data   esp32_temperature   28.5
2024-01-15T10:00:00Z sensor_data   esp32_mq2           120
2024-01-15T10:00:00Z sensor_data   esp32_trash_level   30
2024-01-15T10:00:00Z sensor_data   raspi_lux           450
2024-01-15T10:00:00Z sensor_data   raspi_pir           1
```

If you see data like this, InfluxDB is working correctly! ✅

