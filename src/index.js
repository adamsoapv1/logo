#!/usr/bin/env node

const config = require('./config');
const ErrorStore = require('./errorStore');
const SlackNotifier = require('./slackNotifier');
const LogWatcher = require('./logWatcher');

// ASCII Art Banner
const banner = `
╔═══════════════════════════════════════════╗
║   Server Error Monitor v1.0.0             ║
║   Real-time 500 Error Tracking            ║
╚═══════════════════════════════════════════╝
`;

class ErrorMonitor {
  constructor() {
    this.errorStore = new ErrorStore();
    this.slackNotifier = new SlackNotifier();
    this.logWatcher = new LogWatcher(this.errorStore, this.slackNotifier);
  }

  async start() {
    console.log(banner);
    console.log('Starting Server Error Monitor...\n');

    // Validate configuration
    if (!this.validateConfig()) {
      console.error('Configuration validation failed. Please check your .env file.');
      process.exit(1);
    }

    // Test Slack connection if webhook is configured
    if (config.slackWebhookUrl) {
      console.log('Testing Slack connection...');
      const connected = await this.slackNotifier.testConnection();
      if (connected) {
        console.log('✓ Slack connected successfully\n');
      } else {
        console.warn('⚠ Slack connection failed, but monitoring will continue\n');
      }
    } else {
      console.warn('⚠ Slack webhook not configured. Errors will only be logged locally.\n');
    }

    // Start watching logs
    this.logWatcher.start(config.logPaths);

    // Set up periodic stats reporting (every hour)
    this.setupPeriodicReports();

    // Handle graceful shutdown
    this.setupShutdownHandlers();

    console.log('\n✓ Monitoring active! Press Ctrl+C to stop.\n');
    this.printStatus();
  }

  validateConfig() {
    console.log('Configuration:');
    console.log(`  Log paths: ${config.logPaths.join(', ')}`);
    console.log(`  Slack webhook: ${config.slackWebhookUrl ? 'Configured' : 'Not configured'}`);
    console.log(`  Alert on error: ${config.alertOnError}`);
    console.log(`  Error cooldown: ${config.errorCooldown}ms`);
    console.log(`  Max stored errors: ${config.maxStoredErrors}`);
    console.log(`  Log format: ${config.logFormat}\n`);

    if (config.logPaths.length === 0) {
      console.error('Error: No log paths configured');
      return false;
    }

    return true;
  }

  setupPeriodicReports() {
    // Send hourly error summary if there are errors
    setInterval(() => {
      const recentErrors = this.errorStore.getRecent(60);
      if (recentErrors.length > 0 && config.slackWebhookUrl) {
        console.log(`\n📊 Sending hourly error summary (${recentErrors.length} errors)...`);
        this.slackNotifier.sendErrorSummary(recentErrors, '1 hour');
      }
    }, 60 * 60 * 1000); // Every hour

    // Print status every 5 minutes
    setInterval(() => {
      this.printStatus();
    }, 5 * 60 * 1000);
  }

  printStatus() {
    const stats = this.errorStore.getStats(60);
    console.log(`\n📈 Status Update:`);
    console.log(`  Errors (last hour): ${stats.total}`);
    console.log(`  Total stored: ${this.errorStore.count()}`);
    if (stats.total > 0) {
      console.log(`  Top endpoints:`);
      stats.topEndpoints.slice(0, 3).forEach(endpoint => {
        console.log(`    - ${endpoint.url}: ${endpoint.count} errors`);
      });
    }
  }

  setupShutdownHandlers() {
    const shutdown = async (signal) => {
      console.log(`\n\nReceived ${signal}. Shutting down gracefully...`);

      // Stop watching logs
      this.logWatcher.stop();

      // Send final summary
      const recentErrors = this.errorStore.getRecent(60);
      if (recentErrors.length > 0 && config.slackWebhookUrl) {
        console.log('Sending final error summary...');
        await this.slackNotifier.sendErrorSummary(recentErrors, 'final hour');
      }

      console.log('Goodbye! 👋\n');
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  }
}

// Start the monitor
const monitor = new ErrorMonitor();
monitor.start().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});

// Export for testing
module.exports = ErrorMonitor;
