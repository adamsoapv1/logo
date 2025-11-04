const config = require('./config');

class ErrorParser {
  /**
   * Parse a log line and extract error information if it's a 500 error
   * @param {string} logLine - The log line to parse
   * @returns {Object|null} - Parsed error object or null if not a 500 error
   */
  static parse(logLine) {
    try {
      if (config.logFormat === 'json') {
        return this.parseJSON(logLine);
      } else {
        return this.parseText(logLine);
      }
    } catch (error) {
      console.error('Error parsing log line:', error.message);
      return null;
    }
  }

  /**
   * Parse JSON formatted logs
   */
  static parseJSON(logLine) {
    const logEntry = JSON.parse(logLine);

    // Check for 500 status code
    const statusCode = logEntry.status || logEntry.statusCode || logEntry.code;
    if (!statusCode || statusCode < 500 || statusCode >= 600) {
      return null;
    }

    return {
      timestamp: logEntry.timestamp || logEntry.time || new Date().toISOString(),
      statusCode: statusCode,
      method: logEntry.method || logEntry.httpMethod || 'UNKNOWN',
      url: logEntry.url || logEntry.path || logEntry.endpoint || 'Unknown endpoint',
      message: logEntry.message || logEntry.error || logEntry.errorMessage || 'No message',
      stackTrace: logEntry.stack || logEntry.stackTrace || logEntry.trace || null,
      userId: logEntry.userId || logEntry.user || null,
      requestId: logEntry.requestId || logEntry.reqId || null,
      ip: logEntry.ip || logEntry.clientIp || null,
      raw: logLine
    };
  }

  /**
   * Parse text formatted logs (common log formats like Apache, Nginx, etc.)
   */
  static parseText(logLine) {
    // Look for 500-599 status codes in the log line
    const statusMatch = logLine.match(/\b(5\d{2})\b/);
    if (!statusMatch) {
      return null;
    }

    const statusCode = parseInt(statusMatch[1], 10);

    // Extract common fields using regex patterns
    const timestampMatch = logLine.match(/\[(.*?)\]/) ||
                          logLine.match(/(\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2})/);
    const methodMatch = logLine.match(/\b(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\b/i);
    const urlMatch = logLine.match(/"(GET|POST|PUT|DELETE|PATCH|HEAD|OPTIONS)\s+([^\s"]+)/i) ||
                    logLine.match(/\s(\/[^\s"]*)/);
    const ipMatch = logLine.match(/\b(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\b/);

    return {
      timestamp: timestampMatch ? timestampMatch[1] : new Date().toISOString(),
      statusCode: statusCode,
      method: methodMatch ? methodMatch[1].toUpperCase() : 'UNKNOWN',
      url: urlMatch ? (urlMatch[2] || urlMatch[1]) : 'Unknown endpoint',
      message: logLine,
      stackTrace: null,
      userId: null,
      requestId: null,
      ip: ipMatch ? ipMatch[1] : null,
      raw: logLine
    };
  }

  /**
   * Format error for display
   */
  static formatError(error) {
    const lines = [
      `Status: ${error.statusCode}`,
      `Method: ${error.method}`,
      `URL: ${error.url}`,
      `Time: ${error.timestamp}`,
    ];

    if (error.ip) lines.push(`IP: ${error.ip}`);
    if (error.userId) lines.push(`User: ${error.userId}`);
    if (error.requestId) lines.push(`Request ID: ${error.requestId}`);
    if (error.message && error.message !== error.raw) lines.push(`Message: ${error.message}`);
    if (error.stackTrace) lines.push(`Stack: ${error.stackTrace.substring(0, 500)}...`);

    return lines.join('\n');
  }
}

module.exports = ErrorParser;
