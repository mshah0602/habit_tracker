const nodemailer  = require('nodemailer');
const Handlebars  = require('handlebars');
const fs          = require('fs');
const path        = require('path');

// ─── Transporter ──────────────────────────────────────────────────────────────

const transporter = nodemailer.createTransport({
  host:   process.env.EMAIL_HOST   || 'smtp.gmail.com',
  port:   parseInt(process.env.EMAIL_PORT || '587', 10),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// ─── Template cache ───────────────────────────────────────────────────────────

const templateCache = new Map();

/**
 * Load and compile a Handlebars template by name (cached).
 * @param {string} templateName - Filename without extension (e.g. 'welcome')
 * @returns {HandlebarsTemplateDelegate}
 */
const getTemplate = (templateName) => {
  if (templateCache.has(templateName)) return templateCache.get(templateName);

  const filePath = path.join(__dirname, 'templates', `${templateName}.hbs`);
  const source   = fs.readFileSync(filePath, 'utf8');
  const compiled = Handlebars.compile(source);
  templateCache.set(templateName, compiled);
  return compiled;
};

// Register Handlebars helpers
Handlebars.registerHelper('plural', function(count) { return count !== 1; });

// ─── Core send function ───────────────────────────────────────────────────────

/**
 * Compile a Handlebars template and send an email.
 * Retries once after a 2-second delay on failure.
 * NEVER throws — logs errors to console and returns success/failure bool.
 *
 * @param {{ to: string, subject: string, template: string, data: object }} opts
 * @returns {Promise<boolean>} true if sent successfully
 */
const sendEmail = async ({ to, subject, template, data }) => {
  const enrichedData = {
    ...data,
    year:           new Date().getFullYear(),
    appUrl:         process.env.FRONTEND_URL || process.env.APP_URL || 'http://localhost:5173',
    preferencesUrl: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/settings/notifications`,
  };

  const attempt = async () => {
    const compiledTemplate = getTemplate(template);
    const html = compiledTemplate(enrichedData);

    await transporter.sendMail({
      from:    process.env.EMAIL_FROM || '"HabitFlow" <no-reply@habitflow.app>',
      to,
      subject,
      html,
    });
  };

  try {
    await attempt();
    console.log(`[email] ✓ Sent '${template}' to ${to}`);
    return true;
  } catch (firstErr) {
    console.warn(`[email] First attempt failed for '${template}' to ${to}: ${firstErr.message}. Retrying in 2s...`);
    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      await attempt();
      console.log(`[email] ✓ Retry succeeded for '${template}' to ${to}`);
      return true;
    } catch (secondErr) {
      console.error(`[email] ✗ Both attempts failed for '${template}' to ${to}: ${secondErr.message}`);
      return false;
    }
  }
};

// ─── Typed send helpers ───────────────────────────────────────────────────────

/**
 * Send a welcome email to a new user.
 * @param {{ id: string, name: string, email: string }} user
 * @returns {Promise<boolean>}
 */
const sendWelcomeEmail = async (user) => {
  return sendEmail({
    to:       user.email,
    subject:  `Welcome to HabitFlow, ${user.name}!`,
    template: 'welcome',
    data:     { name: user.name },
  });
};

/**
 * Send a daily reminder email listing incomplete habits.
 * Only sends if there is at least 1 incomplete habit.
 *
 * @param {{ name: string, email: string }} user
 * @param {Array<{ title: string, icon: string, current_streak: number }>} habits - incomplete habits
 * @returns {Promise<boolean>}
 */
const sendReminderEmail = async (user, habits) => {
  if (!habits || habits.length === 0) return false;

  return sendEmail({
    to:       user.email,
    subject:  `${habits.length} habit${habits.length > 1 ? 's' : ''} waiting for you today`,
    template: 'reminder',
    data: {
      name:            user.name,
      incompleteCount: habits.length,
      habits,
    },
  });
};

/** Milestone thresholds and motivational copy */
const MILESTONES     = [7, 14, 30, 60, 100];
const MILESTONE_MSGS = {
  7:   "One week down — the habit is forming!",
  14:  "Two weeks of consistency. You're unstoppable!",
  30:  "A full month! You've built a real habit. 🏆",
  60:  "60 days! You're in elite territory now.",
  100: "100 days. Absolutely legendary. 🌟",
};

/**
 * Send a streak milestone celebration email.
 * @param {{ name: string, email: string }} user
 * @param {{ title: string, icon: string }} habit
 * @param {number} streakCount
 * @returns {Promise<boolean>}
 */
const sendStreakMilestoneEmail = async (user, habit, streakCount) => {
  const nextMilestone = MILESTONES.find((m) => m > streakCount) || null;
  const prev          = MILESTONES.filter((m) => m <= streakCount).pop() || 0;
  const progressPercent = nextMilestone
    ? Math.round(((streakCount - prev) / (nextMilestone - prev)) * 100)
    : 100;

  return sendEmail({
    to:       user.email,
    subject:  `🔥 ${streakCount} day streak on ${habit.title}!`,
    template: 'streak-milestone',
    data: {
      name:               user.name,
      habitName:          habit.title,
      streakCount,
      motivationalMessage: MILESTONE_MSGS[streakCount] || `${streakCount} days strong!`,
      nextMilestone,
      progressPercent,
    },
  });
};

const WEEKLY_QUOTES = [
  "Small daily improvements lead to staggering long-term results.",
  "You don't rise to the level of your goals, you fall to the level of your systems.",
  "Success is the sum of small efforts, repeated day in and day out.",
  "The secret of getting ahead is getting started.",
  "Progress, not perfection.",
];

/**
 * Send a weekly summary email.
 * @param {{ name: string, email: string }} user
 * @param {{ completedCount: number, totalDue: number, topHabit: object, longestStreak: number,
 *           weeklyCompletionRate: number, habitBreakdown: Array }} summaryData
 * @returns {Promise<boolean>}
 */
const sendWeeklySummaryEmail = async (user, summaryData) => {
  const quote = WEEKLY_QUOTES[Math.floor(Math.random() * WEEKLY_QUOTES.length)];
  return sendEmail({
    to:       user.email,
    subject:  `Your week in habits — ${summaryData.weeklyCompletionRate}% complete`,
    template: 'weekly-summary',
    data: {
      name:               user.name,
      motivationalQuote:  quote,
      ...summaryData,
    },
  });
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendReminderEmail,
  sendStreakMilestoneEmail,
  sendWeeklySummaryEmail,
  MILESTONES,
};
