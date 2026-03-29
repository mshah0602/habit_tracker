require('dotenv').config();
const http = require('http');
const app  = require('./src/app');
const { initSocket } = require('./src/realtime/socket');

const PORT = process.env.PORT || 3000;

// ─── Create HTTP server from Express app ─────────────────────────────────────
// Socket.io must attach to the raw http.Server, NOT the Express app directly.
const httpServer = http.createServer(app);

// ─── Attach Socket.io ─────────────────────────────────────────────────────────
const io = initSocket(httpServer);

// ─── Start server ─────────────────────────────────────────────────────────────
httpServer.listen(PORT, () => {
  console.log(`[server] Habit Tracker API running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  console.log(`[server] WebSocket server ready on ws://localhost:${PORT}`);
});

// ─── Graceful shutdown ─────────────────────────────────────────────────────────
const shutdown = (signal) => {
  console.log(`[server] ${signal} received. Closing HTTP + WebSocket server...`);
  // Close Socket.io connections first
  io.close(() => {
    console.log('[server] Socket.io server closed.');
  });
  httpServer.close(() => {
    console.log('[server] HTTP server closed.');
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));
