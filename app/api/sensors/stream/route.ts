import { NextRequest } from "next/server";
import { subscribe, initMQTT, getCurrentData } from "@/lib/mqtt";
import { addRecord, initTimeSeries } from "@/lib/influxdb";

// Initialize MQTT and time-series on first import
let initialized = false;

async function ensureInitialized() {
  if (!initialized) {
    await initTimeSeries();
    initMQTT();
    
    // Subscribe to data updates and store in time-series
    subscribe((data) => {
      addRecord(data);
    });
    
    initialized = true;
  }
}

// Server-Sent Events (SSE) endpoint for real-time updates
export async function GET(request: NextRequest) {
  await ensureInitialized();

  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let isClosed = false;

  const stream = new ReadableStream({
    async start(controller) {
      // Send initial data
      try {
        const initialData = getCurrentData();
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(initialData)}\n\n`)
        );
      } catch (error) {
        console.error("Error sending initial SSE data:", error);
      }

      // Subscribe to updates
      unsubscribe = subscribe((data) => {
        // Check if stream is closed before trying to enqueue
        if (isClosed) {
          return;
        }

        try {
          // Check controller state before enqueueing
          // If controller.desiredSize is null, the stream is closed
          if (controller.desiredSize === null) {
            isClosed = true;
            if (unsubscribe) {
              unsubscribe();
              unsubscribe = null;
            }
            return;
          }

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
          );
        } catch (error) {
          // Stream is closed, cleanup
          isClosed = true;
          if (unsubscribe) {
            unsubscribe();
            unsubscribe = null;
          }
          // Don't log errors for closed streams (normal behavior)
          if ((error as Error).name !== "InvalidStateError") {
            console.error("Error sending SSE data:", error);
          }
        }
      });
    },
    cancel() {
      // Cleanup when stream is cancelled
      isClosed = true;
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
    },
  });

  // Handle abort signal from client disconnect
  if (request.signal) {
    request.signal.addEventListener("abort", () => {
      isClosed = true;
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }
    });
  }

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

