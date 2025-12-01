# InfluxDB Query Guide

## Switching to Flux Mode in InfluxDB Cloud

The error you're seeing means the query interface is in **SQL mode** instead of **Flux mode**.

### How to Switch to Flux Mode:

1. **Go to Data Explorer** in InfluxDB Cloud
2. **Look for a dropdown or toggle** at the top that says "SQL" or "Flux"
3. **Click it and select "Flux"**
4. **Or look for a "Script Editor"** button - that's the Flux interface

## Correct Flux Query

Once in Flux mode, use this query:

```flux
from(bucket: "iot-sensors")
  |> range(start: -1h)
  |> filter(fn: (r) => r["_measurement"] == "sensor_data")
  |> limit(n: 100)
```

## Alternative: SQL Query (If You Must Use SQL Mode)

If you need to use SQL mode, here's the equivalent SQL query:

```sql
SELECT *
FROM "sensor_data"
WHERE time >= now() - INTERVAL '1 hour'
ORDER BY time DESC
LIMIT 100
```

**Note**: SQL syntax may vary depending on your InfluxDB version. Flux is recommended for InfluxDB Cloud.

## Finding the Right Interface

### InfluxDB Cloud (cloud2.influxdata.com):

1. **Data Explorer** → Should have Flux by default
2. **Look for tabs**: "Flux" or "Script Editor"
3. **If you see "SQL Editor"**, click "Script Editor" instead

### Alternative: Use Notebooks

1. Go to **"Notebooks"** in the left sidebar
2. Create a new notebook
3. Add a "Data Source" cell
4. This will use Flux by default

## Quick Test Queries

### Get All Recent Data:
```flux
from(bucket: "iot-sensors")
  |> range(start: -1h)
  |> filter(fn: (r) => r["_measurement"] == "sensor_data")
```

### Get Latest Value for Each Sensor:
```flux
from(bucket: "iot-sensors")
  |> range(start: -24h)
  |> filter(fn: (r) => r["_measurement"] == "sensor_data")
  |> group(columns: ["_field"])
  |> last()
```

### Count Records in Last Hour:
```flux
from(bucket: "iot-sensors")
  |> range(start: -1h)
  |> filter(fn: (r) => r["_measurement"] == "sensor_data")
  |> count()
```

### Get Temperature Data Only:
```flux
from(bucket: "iot-sensors")
  |> range(start: -1h)
  |> filter(fn: (r) => r["_measurement"] == "sensor_data")
  |> filter(fn: (r) => r["_field"] == "esp32_temperature")
```

## Troubleshooting

### Still Getting SQL Errors?

1. **Clear the query editor** completely
2. **Make sure you're in Flux/Script mode** (not SQL)
3. **Try the Notebooks interface** instead
4. **Check your InfluxDB version** - Cloud should support Flux

### No Data Showing?

1. **Check time range** - try `-24h` instead of `-1h`
2. **Verify bucket name** matches exactly: `iot-sensors`
3. **Check measurement name** matches: `sensor_data`
4. **Verify data was actually written** (check Next.js server logs)

### Query Returns Empty?

1. **Expand time range**: Change `-1h` to `-24h` or `-7d`
2. **Remove filters temporarily** to see all data:
   ```flux
   from(bucket: "iot-sensors")
     |> range(start: -24h)
     |> limit(n: 100)
   ```
3. **Check if data exists** in the bucket at all

## Visualizing Data

Once your query works:

1. **Click "Submit"** to run the query
2. **Switch to "Graph" view** to see charts
3. **Customize the visualization**:
   - Change X-axis to time
   - Add Y-axes for different fields
   - Apply aggregations (mean, max, min)

## Example: Create a Dashboard

1. **Run your query** in Data Explorer
2. **Click "Save As"** → "Dashboard Cell"
3. **Create a new dashboard** or add to existing
4. **Repeat for other sensors**

This way you can monitor all your IoT sensors in real-time!

