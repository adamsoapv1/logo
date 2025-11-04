# Server Error Monitor 🚨

Real-time monitoring tool that watches server logs for 500 errors and sends alerts to Slack.

## Features

- 🔍 **Real-time log monitoring** - Watches log files continuously for new entries
- 🔥 **500 error detection** - Automatically identifies HTTP 500-599 status codes
- 📢 **Slack integration** - Sends rich, formatted alerts to your Slack channel
- 💾 **Error storage** - Keeps recent errors in memory for quick lookup
- 📊 **Periodic summaries** - Hourly error reports with statistics
- 🛡️ **Smart alerting** - Cooldown period prevents alert spam
- 📝 **Multiple log formats** - Supports both JSON and text-based logs

## Quick Start

### 1. Installation

```bash
# Install dependencies
npm install
```

### 2. Set up Slack Webhook

1. Go to https://api.slack.com/messaging/webhooks
2. Create an Incoming Webhook for your workspace
3. Copy the webhook URL

### 3. Configure Environment

```bash
# Copy example configuration
cp .env.example .env

# Edit .env with your settings
nano .env
```

Required settings:
- `SLACK_WEBHOOK_URL` - Your Slack webhook URL
- `LOG_PATHS` - Path(s) to your server log files

### 4. Run the Monitor

```bash
# Start monitoring
npm start

# Or run directly
node src/index.js
```

## Configuration

All configuration is done via environment variables in `.env`:

### Slack Settings

```env
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
SLACK_CHANNEL=#alerts
```

### Log File Settings

Monitor single or multiple log files:

```env
# Single file
LOG_PATHS=/var/log/app/server.log

# Multiple files
LOG_PATHS=/var/log/app/server.log,/var/log/nginx/error.log,/var/log/api/error.log
```

### Alert Settings

```env
# Send alerts to Slack when errors are detected
ALERT_ON_ERROR=true

# Cooldown period in milliseconds (prevents spam)
ERROR_COOLDOWN_MS=60000
```

### Log Format

The monitor supports two log formats:

**JSON Logs** (recommended):
```env
LOG_FORMAT=json
```

Example JSON log entry:
```json
{"timestamp":"2025-01-15T10:30:45Z","status":500,"method":"POST","url":"/api/users","message":"Internal Server Error","stack":"Error: Database connection failed..."}
```

**Text Logs**:
```env
LOG_FORMAT=text
```

Example text log entry:
```
[2025-01-15 10:30:45] 192.168.1.100 - "POST /api/users HTTP/1.1" 500 1234
```

## How It Works

1. **Log Watching**: Continuously monitors specified log files for new entries
2. **Error Parsing**: Identifies lines containing 500-599 HTTP status codes
3. **Error Storage**: Stores error details (timestamp, endpoint, method, stack trace, etc.)
4. **Slack Alerts**: Sends formatted alerts to Slack when errors are detected
5. **Periodic Reports**: Sends hourly summaries with error statistics

## Slack Alert Format

When a 500 error is detected, you'll receive a Slack message like:

```
🔥 Server Error Detected

500 Error: POST /api/users/create

Status Code: 500
Method: POST
Endpoint: /api/users/create
Timestamp: 2025-01-15T10:30:45Z
Client IP: 192.168.1.100
Request ID: req-abc-123
Error Message: Database connection timeout
```

## Use Cases

### Scenario 1: Proactive Monitoring

The monitor runs continuously and alerts your team immediately when errors occur:

```
Team Member in Slack: "Hey, the app seems slow..."
Error Monitor: 🔥 500 Error: POST /api/orders - Database connection timeout
```

### Scenario 2: Post-Incident Analysis

Review recent errors to troubleshoot issues:

```javascript
// Access error store programmatically
const recentErrors = errorStore.getRecent(60); // Last 60 minutes
const stats = errorStore.getStats();
```

### Scenario 3: Hourly Summaries

Receive periodic reports even when you're not actively monitoring:

```
📊 Error Summary (1 hour)

Total Errors: 15
Unique Endpoints: 3

Top Failing Endpoints:
• /api/users/create: 8 errors
• /api/orders/submit: 5 errors
• /api/payments/process: 2 errors
```

## Advanced Usage

### Programmatic Access

You can extend the monitor with custom functionality:

```javascript
const ErrorMonitor = require('./src/index');
const monitor = new ErrorMonitor();

// Access error store
monitor.errorStore.getRecent(30); // Last 30 minutes
monitor.errorStore.getByUrl('/api/users'); // Specific endpoint
monitor.errorStore.search('timeout'); // Search by keyword

// Get statistics
const stats = monitor.errorStore.getStats(60);
console.log(stats.total); // Total errors
console.log(stats.topEndpoints); // Most failing endpoints
```

### Custom Alert Logic

Modify `src/slackNotifier.js` to customize alert formatting or add additional integrations.

### Multiple Environments

Run separate monitors for different environments:

```bash
# Production
LOG_PATHS=/var/log/prod/server.log npm start

# Staging
LOG_PATHS=/var/log/staging/server.log npm start
```

## Troubleshooting

### Log file not found

If your log file doesn't exist yet, the monitor will wait for it to be created. Ensure the path is correct:

```bash
ls -la /var/log/app/server.log
```

### No alerts in Slack

1. Verify webhook URL is correct in `.env`
2. Check Slack webhook is active
3. Look for error messages in console output
4. Test connection: the monitor sends a test message on startup

### Errors not being detected

1. Check `LOG_FORMAT` matches your log format (json vs text)
2. Verify log entries contain 500-599 status codes
3. Check console output for parsing errors
4. Look at `src/errorParser.js` to customize parsing logic

### Permission denied

Ensure the process has read access to log files:

```bash
sudo chmod 644 /var/log/app/server.log
```

## Architecture

```
src/
├── index.js          # Main entry point, orchestrates components
├── config.js         # Configuration management
├── logWatcher.js     # Watches log files for changes
├── errorParser.js    # Parses log entries and extracts error info
├── errorStore.js     # In-memory storage for recent errors
└── slackNotifier.js  # Slack integration and alert formatting
```

## Production Deployment

### Using PM2

```bash
# Install PM2
npm install -g pm2

# Start monitor
pm2 start src/index.js --name error-monitor

# Auto-restart on system reboot
pm2 startup
pm2 save
```

### Using systemd

Create `/etc/systemd/system/error-monitor.service`:

```ini
[Unit]
Description=Server Error Monitor
After=network.target

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/logo
ExecStart=/usr/bin/node src/index.js
Restart=always
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl enable error-monitor
sudo systemctl start error-monitor
sudo systemctl status error-monitor
```

### Docker

Create `Dockerfile`:

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
CMD ["node", "src/index.js"]
```

Build and run:

```bash
docker build -t error-monitor .
docker run -d --name error-monitor \
  -v /var/log:/var/log:ro \
  --env-file .env \
  error-monitor
```

## Contributing

Feel free to submit issues or pull requests to improve the error monitor.

## License

MIT

## Support

For issues or questions, contact adam@soapmedia.co.uk
