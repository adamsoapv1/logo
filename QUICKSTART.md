# Quick Start Guide

Get the error monitor running in 5 minutes!

## Prerequisites

- Node.js 14+ installed
- Access to server log files
- Slack workspace with webhook permissions

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Set Up Slack

1. Go to https://api.slack.com/messaging/webhooks
2. Click "Create New App" → "From scratch"
3. Give it a name (e.g., "Error Monitor") and select your workspace
4. Click "Incoming Webhooks" → Enable it
5. Click "Add New Webhook to Workspace"
6. Select the channel for alerts (e.g., #alerts)
7. Copy the webhook URL (starts with `https://hooks.slack.com/services/...`)

## Step 3: Configure

```bash
# Copy the example config
cp .env.example .env

# Edit the config
nano .env
```

Set these values:
```env
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
LOG_PATHS=/path/to/your/server.log
LOG_FORMAT=json
```

## Step 4: Test with Sample Data

```bash
# Test the error parser
node examples/test-parser.js
```

## Step 5: Run the Monitor

```bash
npm start
```

You should see:
```
╔═══════════════════════════════════════════╗
║   Server Error Monitor v1.0.0             ║
║   Real-time 500 Error Tracking            ║
╚═══════════════════════════════════════════╝

Testing Slack connection...
✓ Slack connected successfully

Watching: /var/log/app/server.log

✓ Monitoring active! Press Ctrl+C to stop.
```

## Step 6: Test End-to-End

To test if everything works:

1. **Option A**: Generate a test error in your application
2. **Option B**: Append a test error to your log file:

For JSON logs:
```bash
echo '{"timestamp":"'$(date -u +%Y-%m-%dT%H:%M:%SZ)'","status":500,"method":"POST","url":"/api/test","message":"Test error"}' >> /var/log/app/server.log
```

For text logs:
```bash
echo "[$(date '+%Y-%m-%d %H:%M:%S')] 127.0.0.1 - \"GET /test HTTP/1.1\" 500 123 \"Test error\"" >> /var/log/app/server.log
```

You should see:
1. Console output showing the detected error
2. A Slack message in your configured channel

## What's Next?

- **Production Deployment**: See README.md for PM2, systemd, or Docker setup
- **Customize Alerts**: Edit `src/slackNotifier.js` to change alert format
- **Add More Logs**: Update `LOG_PATHS` to monitor multiple files
- **Tune Settings**: Adjust `ERROR_COOLDOWN_MS` to control alert frequency

## Troubleshooting

**"Log file does not exist"**
- Check the path in `.env` is correct
- Ensure you have read permissions: `ls -la /path/to/log`

**"Slack connection failed"**
- Verify webhook URL is correct
- Check webhook is active in Slack settings
- Test manually: `curl -X POST -H 'Content-type: application/json' --data '{"text":"Test"}' YOUR_WEBHOOK_URL`

**"Errors not detected"**
- Verify `LOG_FORMAT` matches your log type (json vs text)
- Check logs contain 500-599 status codes
- Run `node examples/test-parser.js` to test parsing

## Need Help?

See the full [README.md](README.md) for detailed documentation.
