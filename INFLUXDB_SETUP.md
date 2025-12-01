# InfluxDB Time-Series Database Setup Guide

This guide will help you set up InfluxDB (free, open-source time-series database) for storing historical IoT sensor data.

## Option 1: InfluxDB Cloud (Free Tier - Recommended)

### Step 1: Create InfluxDB Cloud Account

1. **Sign up for InfluxDB Cloud**:
   - Go to https://cloud2.influxdata.com/signup
   - Click "Sign Up Free"
   - Create an account (free tier available)

2. **Create a Free Organization**:
   - After signing up, you'll be prompted to create an organization
   - Choose a name (e.g., "iot-dashboard")
   - Select the free tier

### Step 2: Create a Bucket

1. **Navigate to Data → Buckets**:
   - Click "Create Bucket"
   - Name: `iot-sensors` (or your preferred name)
   - Retention: Choose retention period (e.g., 30 days for free tier)
   - Click "Create"

### Step 3: Create an API Token

1. **Navigate to Load Data → API Tokens**:
   - Click "Generate API Token"
   - Choose "Read/Write Token"
   - Description: "IoT Dashboard Token"
   - Select your bucket: `iot-sensors`
   - Click "Save"
   - **IMPORTANT**: Copy the token immediately (you won't see it again!)

### Step 4: Get Your Connection Details

From your InfluxDB Cloud dashboard:

1. **Organization Name**: 
   - Found in the top-left of the dashboard
   - Or in Settings → Profile

2. **Cluster URL**:
   - Found in Settings → Profile → InfluxDB Connection Details
   - Format: `https://us-east-1-1.aws.cloud2.influxdata.com` (varies by region)

3. **Bucket Name**: The bucket you created (e.g., `iot-sensors`)

### Step 5: Configure Your Next.js App

Update your `.env.local` file:

```env
# InfluxDB Cloud Configuration
INFLUX_URL=https://us-east-1-1.aws.cloud2.influxdata.com
INFLUX_TOKEN=your-api-token-here
INFLUX_ORG=your-org-name
INFLUX_BUCKET=iot-sensors
```

**Example**:
```env
INFLUX_URL=https://us-east-1-1.aws.cloud2.influxdata.com
INFLUX_TOKEN=abc123def456ghi789jkl012mno345pqr678stu901vwx234yz
INFLUX_ORG=my-iot-org
INFLUX_BUCKET=iot-sensors
```

## Option 2: Local InfluxDB (Self-Hosted)

### Step 1: Install InfluxDB

#### macOS (using Homebrew)

```bash
brew install influxdb
brew services start influxdb
```

#### Linux (Ubuntu/Debian)

```bash
# Add InfluxData repository
curl -s https://repos.influxdata.com/influxdb.key | sudo apt-key add -
source /etc/os-release
echo "deb https://repos.influxdata.com/${ID} ${VERSION_CODENAME} stable" | sudo tee /etc/apt/sources.list.d/influxdb.list

# Install InfluxDB
sudo apt-get update
sudo apt-get install influxdb
sudo systemctl start influxdb
sudo systemctl enable influxdb
```

#### Docker

```bash
docker run -d -p 8086:8086 \
  -v influxdb-storage:/var/lib/influxdb2 \
  -v influxdb-config:/etc/influxdb2 \
  -e DOCKER_INFLUXDB_INIT_MODE=setup \
  -e DOCKER_INFLUXDB_INIT_USERNAME=admin \
  -e DOCKER_INFLUXDB_INIT_PASSWORD=yourpassword \
  -e DOCKER_INFLUXDB_INIT_ORG=my-org \
  -e DOCKER_INFLUXDB_INIT_BUCKET=iot-sensors \
  -e DOCKER_INFLUXDB_INIT_ADMIN_TOKEN=your-token \
  influxdb:latest
```

### Step 2: Initial Setup (First Time)

1. **Access InfluxDB UI**:
   - Open http://localhost:8086 in your browser
   - Complete the initial setup:
     - Create admin user
     - Create organization
     - Create bucket: `iot-sensors`

2. **Create API Token**:
   - Go to Data → API Tokens
   - Create a token with read/write access to your bucket

### Step 3: Configure Your Next.js App

Update your `.env.local` file:

```env
# Local InfluxDB Configuration
INFLUX_URL=http://localhost:8086
INFLUX_TOKEN=your-api-token-here
INFLUX_ORG=my-org
INFLUX_BUCKET=iot-sensors
```

## Verification

1. **Start your Next.js app**:
   ```bash
   pnpm dev
   ```

2. **Check server logs** for:
   ```
   InfluxDB initialized: http://localhost:8086
   Bucket: iot-sensors, Org: my-org
   ```

3. **Publish test MQTT data**:
   ```bash
   mosquitto_pub -h your-broker -t "esp32/temperature" -m "28.5"
   ```

4. **Verify data in InfluxDB**:
   - **Cloud**: Go to Data Explorer in InfluxDB Cloud dashboard
   - **Local**: Go to http://localhost:8086 → Data Explorer
   - Run query: `from(bucket: "iot-sensors") |> range(start: -1h)`

## Free Tier Limits

### InfluxDB Cloud Free Tier

- **Data Retention**: 30 days
- **Data Ingestion**: Limited (check current limits)
- **Query Rate**: Limited
- **Perfect for**: Development and small IoT projects

### Local InfluxDB

- **Unlimited**: No restrictions
- **Self-hosted**: Full control
- **Perfect for**: Production deployments

## Troubleshooting

### Connection Issues

1. **"INFLUX_TOKEN not set"**:
   - Ensure `INFLUX_TOKEN` is set in `.env.local`
   - Restart your Next.js server

2. **"Connection refused"**:
   - Check if InfluxDB is running: `brew services list` (macOS) or `systemctl status influxdb` (Linux)
   - Verify URL is correct (no trailing slash)
   - Check firewall settings

3. **"Unauthorized"**:
   - Verify your API token is correct
   - Check token has read/write permissions
   - For cloud, ensure token hasn't expired

### Data Not Appearing

1. **Check InfluxDB logs**:
   ```bash
   # macOS
   tail -f /opt/homebrew/var/log/influxdb/influxdb.log
   
   # Linux
   sudo journalctl -u influxdb -f
   ```

2. **Verify bucket name** matches in `.env.local`

3. **Check MQTT data is being received** (check Next.js server logs)

4. **Query InfluxDB directly**:
   ```bash
   # Using InfluxDB CLI (if installed)
   influx query 'from(bucket:"iot-sensors") |> range(start: -1h)'
   ```

## Migration from JSON Storage

If you were using the old JSON-based storage:

1. **Old data**: The JSON file in `data/timeseries.json` won't be automatically migrated
2. **New data**: All new data will go to InfluxDB
3. **To migrate old data**: You can write a script to read the JSON file and write to InfluxDB

## Next Steps

Once configured:
- ✅ Historical data stored in InfluxDB
- ✅ Efficient time-series queries
- ✅ Scalable for large datasets
- ✅ Built-in data retention policies
- ✅ Query interface in InfluxDB dashboard

Your time-series database is now ready! 🎉

