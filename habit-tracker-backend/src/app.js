const express = require('express');
const app = express();

// ─── Built-in Middleware ───────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ─── CORS (basic; adjust origins for production) ──────────────────────────────
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────────────
const authRoutes       = require('./modules/auth/auth.routes');
const habitRoutes      = require('./modules/habits/habits.routes');
const checkinRoutes    = require('./modules/checkins/checkins.routes');
const streakRoutes     = require('./modules/streaks/streaks.routes');
const reminderRoutes   = require('./modules/reminders/reminders.routes');
const categoryRoutes   = require('./modules/categories/categories.routes');
const notificationRoutes = require('./modules/notifications/notifications.routes');

const { initScheduler } = require('./notifications/scheduler');

app.use('/api/auth',       authRoutes);
app.use('/api/habits',     habitRoutes);
app.use('/api/checkins',   checkinRoutes);
app.use('/api/streaks',    streakRoutes);
app.use('/api/reminders',  reminderRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/notifications', notificationRoutes);

// ─── Initialize Scheduler ────────────────────────────────────────────────────
initScheduler();

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

// ─── 404 Handler ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` },
  });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
const errorHandler = require('./middleware/errorHandler');
app.use(errorHandler);

module.exports = app;
