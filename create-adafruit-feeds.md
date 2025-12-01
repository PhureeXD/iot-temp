# Create Adafruit IO Feeds

Your credentials are working! You just need to create the feeds first.

## Quick Steps:

1. **Go to Adafruit IO Feeds**: https://io.adafruit.com/your-username/feeds

2. **Click "New Feed"** for each sensor:

   Create these 5 feeds (exact names):
   - `esp32-mq135`
   - `esp32-temperature`
   - `esp32-trash-level`
   - `raspi-lux`
   - `raspi-pir`

3. **After creating all feeds**, run the test script again:
   ```bash
   ./send-test-data.sh
   ```

## Alternative: Create via API

You can also create feeds programmatically using the Adafruit IO API.

