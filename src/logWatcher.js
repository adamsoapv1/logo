const { Tail } = require('tail');
const fs = require('fs');
const ErrorParser = require('./errorParser');

class LogWatcher {
  constructor(errorStore, slackNotifier) {
    this.errorStore = errorStore;
    this.slackNotifier = slackNotifier;
    this.watchers = [];
    this.isRunning = false;
  }

  /**
   * Start watching log files
   */
  start(logPaths) {
    if (this.isRunning) {
      console.log('Log watcher is already running');
      return;
    }

    console.log('Starting log watcher...');
    this.isRunning = true;

    logPaths.forEach(logPath => {
      try {
        this.watchFile(logPath);
      } catch (error) {
        console.error(`Failed to watch ${logPath}:`, error.message);
      }
    });

    console.log(`Watching ${this.watchers.length} log file(s)`);
  }

  /**
   * Watch a single log file
   */
  watchFile(logPath) {
    // Check if file exists
    if (!fs.existsSync(logPath)) {
      console.warn(`Log file does not exist: ${logPath}`);
      console.log(`Will watch for file creation: ${logPath}`);
    }

    const tail = new Tail(logPath, {
      fromBeginning: false,
      follow: true,
      useWatchFile: true,
      flushAtEOF: true
    });

    tail.on('line', (line) => {
      this.processLogLine(line, logPath);
    });

    tail.on('error', (error) => {
      console.error(`Error watching ${logPath}:`, error.message);
    });

    this.watchers.push({
      path: logPath,
      tail: tail
    });

    console.log(`Watching: ${logPath}`);
  }

  /**
   * Process a log line
   */
  processLogLine(line, logPath) {
    if (!line || !line.trim()) {
      return;
    }

    try {
      // Parse the log line
      const error = ErrorParser.parse(line);

      if (error) {
        console.log(`\n🔥 500 Error detected in ${logPath}:`);
        console.log(ErrorParser.formatError(error));
        console.log('---');

        // Store the error
        this.errorStore.add(error);

        // Send alert to Slack
        this.slackNotifier.sendErrorAlert(error)
          .then(sent => {
            if (sent) {
              console.log('✓ Alert sent to Slack');
            }
          })
          .catch(err => {
            console.error('Failed to send alert:', err.message);
          });
      }
    } catch (error) {
      console.error('Error processing log line:', error.message);
    }
  }

  /**
   * Stop watching all log files
   */
  stop() {
    console.log('Stopping log watcher...');
    this.watchers.forEach(watcher => {
      try {
        watcher.tail.unwatch();
      } catch (error) {
        console.error(`Error stopping watcher for ${watcher.path}:`, error.message);
      }
    });

    this.watchers = [];
    this.isRunning = false;
    console.log('Log watcher stopped');
  }

  /**
   * Get watcher status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      watchedFiles: this.watchers.map(w => w.path),
      errorCount: this.errorStore.count()
    };
  }
}

module.exports = LogWatcher;
