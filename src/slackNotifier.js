const axios = require('axios');
const config = require('./config');
const ErrorParser = require('./errorParser');

class SlackNotifier {
  constructor() {
    this.webhookUrl = config.slackWebhookUrl;
    this.channel = config.slackChannel;
    this.recentAlerts = new Map(); // Track recent alerts to avoid spam
  }

  /**
   * Send error alert to Slack
   * @param {Object} error - Parsed error object
   */
  async sendErrorAlert(error) {
    if (!this.webhookUrl) {
      console.warn('Slack webhook URL not configured. Skipping alert.');
      return false;
    }

    // Check cooldown to prevent spam
    if (this.isInCooldown(error)) {
      console.log(`Skipping alert for ${error.url} - in cooldown period`);
      return false;
    }

    try {
      const message = this.formatErrorMessage(error);
      await this.sendMessage(message);
      this.recordAlert(error);
      return true;
    } catch (err) {
      console.error('Failed to send Slack alert:', err.message);
      return false;
    }
  }

  /**
   * Send a custom message to Slack
   */
  async sendMessage(message) {
    const payload = typeof message === 'string'
      ? { text: message }
      : message;

    if (this.channel && !payload.channel) {
      payload.channel = this.channel;
    }

    await axios.post(this.webhookUrl, payload, {
      headers: { 'Content-Type': 'application/json' }
    });
  }

  /**
   * Format error as a rich Slack message
   */
  formatErrorMessage(error) {
    const color = error.statusCode >= 500 ? 'danger' : 'warning';
    const emoji = error.statusCode >= 500 ? '🔥' : '⚠️';

    return {
      channel: this.channel,
      username: 'Error Monitor',
      icon_emoji: ':rotating_light:',
      text: `${emoji} *Server Error Detected*`,
      attachments: [
        {
          color: color,
          title: `${error.statusCode} Error: ${error.method} ${error.url}`,
          fields: [
            {
              title: 'Status Code',
              value: `${error.statusCode}`,
              short: true
            },
            {
              title: 'Method',
              value: error.method,
              short: true
            },
            {
              title: 'Endpoint',
              value: error.url,
              short: false
            },
            {
              title: 'Timestamp',
              value: error.timestamp,
              short: true
            },
            ...(error.ip ? [{
              title: 'Client IP',
              value: error.ip,
              short: true
            }] : []),
            ...(error.userId ? [{
              title: 'User ID',
              value: error.userId,
              short: true
            }] : []),
            ...(error.requestId ? [{
              title: 'Request ID',
              value: error.requestId,
              short: true
            }] : []),
            ...(error.message && error.message !== error.raw ? [{
              title: 'Error Message',
              value: error.message.substring(0, 300),
              short: false
            }] : []),
          ],
          footer: 'Server Error Monitor',
          ts: Math.floor(new Date(error.timestamp).getTime() / 1000)
        }
      ]
    };
  }

  /**
   * Send error summary to Slack
   */
  async sendErrorSummary(errors, timeframe = '1 hour') {
    if (!this.webhookUrl || errors.length === 0) {
      return false;
    }

    const statusCounts = {};
    const endpointCounts = {};

    errors.forEach(error => {
      statusCounts[error.statusCode] = (statusCounts[error.statusCode] || 0) + 1;
      endpointCounts[error.url] = (endpointCounts[error.url] || 0) + 1;
    });

    const topEndpoints = Object.entries(endpointCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([url, count]) => `• ${url}: ${count} errors`)
      .join('\n');

    const message = {
      channel: this.channel,
      username: 'Error Monitor',
      icon_emoji: ':chart_with_upwards_trend:',
      text: `📊 *Error Summary (${timeframe})*`,
      attachments: [
        {
          color: 'warning',
          fields: [
            {
              title: 'Total Errors',
              value: `${errors.length}`,
              short: true
            },
            {
              title: 'Unique Endpoints',
              value: `${Object.keys(endpointCounts).length}`,
              short: true
            },
            {
              title: 'Top Failing Endpoints',
              value: topEndpoints || 'None',
              short: false
            },
            {
              title: 'Status Code Breakdown',
              value: Object.entries(statusCounts)
                .map(([code, count]) => `${code}: ${count}`)
                .join(', '),
              short: false
            }
          ],
          footer: 'Server Error Monitor',
          ts: Math.floor(Date.now() / 1000)
        }
      ]
    };

    try {
      await this.sendMessage(message);
      return true;
    } catch (err) {
      console.error('Failed to send error summary:', err.message);
      return false;
    }
  }

  /**
   * Check if error is in cooldown period
   */
  isInCooldown(error) {
    const key = `${error.statusCode}-${error.url}`;
    const lastAlert = this.recentAlerts.get(key);

    if (!lastAlert) {
      return false;
    }

    const timeSinceLastAlert = Date.now() - lastAlert;
    return timeSinceLastAlert < config.errorCooldown;
  }

  /**
   * Record alert timestamp
   */
  recordAlert(error) {
    const key = `${error.statusCode}-${error.url}`;
    this.recentAlerts.set(key, Date.now());

    // Clean up old entries (older than 10 minutes)
    const tenMinutesAgo = Date.now() - (10 * 60 * 1000);
    for (const [key, timestamp] of this.recentAlerts.entries()) {
      if (timestamp < tenMinutesAgo) {
        this.recentAlerts.delete(key);
      }
    }
  }

  /**
   * Test Slack connection
   */
  async testConnection() {
    try {
      await this.sendMessage({
        text: '✅ Server Error Monitor is online and connected to Slack!',
        attachments: [
          {
            color: 'good',
            text: 'Monitoring is now active. You will receive alerts when 500 errors are detected.'
          }
        ]
      });
      return true;
    } catch (error) {
      console.error('Slack connection test failed:', error.message);
      return false;
    }
  }
}

module.exports = SlackNotifier;
