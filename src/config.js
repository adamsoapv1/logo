require('dotenv').config();

module.exports = {
  // Slack configuration
  slackWebhookUrl: process.env.SLACK_WEBHOOK_URL || '',
  slackChannel: process.env.SLACK_CHANNEL || '#alerts',

  // Log file paths to monitor (comma-separated)
  logPaths: (process.env.LOG_PATHS || '/var/log/app/server.log').split(',').map(p => p.trim()),

  // Error storage settings
  maxStoredErrors: parseInt(process.env.MAX_STORED_ERRORS || '100', 10),

  // Alert settings
  alertOnError: process.env.ALERT_ON_ERROR !== 'false', // true by default
  errorCooldown: parseInt(process.env.ERROR_COOLDOWN_MS || '60000', 10), // 1 minute default

  // Log format settings
  logFormat: process.env.LOG_FORMAT || 'json', // 'json' or 'text'
};
