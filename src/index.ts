import app, { ensureServerReady } from "./app.js";
import { env } from "./config/env.js";

async function start() {
  try {
    await ensureServerReady();
    app.listen(env.port, () => {
      console.log(`🚀 PixelMart API running on http://localhost:${env.port}`);
      console.log(`   Allowed origins: ${env.allowedOrigins.join(", ")}`);
    });
  } catch (err) {
    console.error("Failed to start PixelMart API:", err);
    process.exit(1);
  }
}

start();
