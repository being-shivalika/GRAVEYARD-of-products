require('dotenv').config();
const { connectDB, disconnectDB } = require('./src/config/db');
const { createApp } = require('./app');

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    // Validate required env early before connecting
    const { app } = createApp();
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`Graveyard API server running on http://localhost:${PORT} (MongoDB + strict user isolation enabled)`);
    });

    const shutdown = async (signal) => {
      console.log(`\nReceived ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[Startup Failed]', err.message);
    process.exit(1);
  }
}

start();
