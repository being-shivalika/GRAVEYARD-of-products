const mongoose = require('mongoose');

let cachedPromise = null;
let listenersBound = false;

function bindConnectionListeners() {
  if (listenersBound) return;
  listenersBound = true;

  mongoose.connection.on('error', (err) => {
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[MongoDB] Disconnected from database.');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('[MongoDB] Reconnected to database.');
  });
}

function getSafeHost(connection) {
  return connection?.host || 'unknown-host';
}

async function connectDB(uriOverride, options = {}) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (cachedPromise) {
    return cachedPromise;
  }

  const uri = uriOverride || process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Set MONGODB_URI in server/.env before starting the server.'
    );
  }

  if (!uriOverride && !process.env.MONGODB_URI && process.env.MONGO_URI) {
    console.warn('[MongoDB] MONGO_URI is deprecated; please rename it to MONGODB_URI in server/.env.');
  }

  const dbName = options.dbName || process.env.MONGODB_DB_NAME || 'graveyard';

  bindConnectionListeners();

  cachedPromise = mongoose
    .connect(uri, {
      dbName,
      serverSelectionTimeoutMS: options.serverSelectionTimeoutMS || 10000,
      maxPoolSize: options.maxPoolSize || 10,
      autoIndex: process.env.NODE_ENV !== 'production',
    })
    .then((conn) => {
      console.log(`[MongoDB] Connected (host: ${getSafeHost(conn.connection)}, db: ${conn.connection.name})`);
      return conn.connection;
    })
    .catch((err) => {
      cachedPromise = null;
      throw err;
    });

  return cachedPromise;
}

async function disconnectDB() {
  cachedPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function isDBConnected() {
  return mongoose.connection.readyState === 1;
}

function getDBStatus() {
  const stateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    connected: mongoose.connection.readyState === 1,
    state: stateMap[mongoose.connection.readyState] || 'unknown',
    dbName: mongoose.connection.name || null,
  };
}

module.exports = {
  connectDB,
  disconnectDB,
  isDBConnected,
  getDBStatus,
};
