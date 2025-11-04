const config = require('./config');

class ErrorStore {
  constructor(maxSize = config.maxStoredErrors) {
    this.errors = [];
    this.maxSize = maxSize;
  }

  /**
   * Add an error to the store
   */
  add(error) {
    this.errors.unshift({
      ...error,
      id: this.generateId(),
      storedAt: new Date().toISOString()
    });

    // Trim to max size
    if (this.errors.length > this.maxSize) {
      this.errors = this.errors.slice(0, this.maxSize);
    }
  }

  /**
   * Get all errors
   */
  getAll() {
    return [...this.errors];
  }

  /**
   * Get recent errors within a time window
   * @param {number} minutes - Number of minutes to look back
   */
  getRecent(minutes = 60) {
    const cutoff = new Date(Date.now() - minutes * 60 * 1000);
    return this.errors.filter(error => {
      const errorTime = new Date(error.timestamp);
      return errorTime >= cutoff;
    });
  }

  /**
   * Get errors by status code
   */
  getByStatus(statusCode) {
    return this.errors.filter(error => error.statusCode === statusCode);
  }

  /**
   * Get errors by URL pattern
   */
  getByUrl(urlPattern) {
    const pattern = new RegExp(urlPattern, 'i');
    return this.errors.filter(error => pattern.test(error.url));
  }

  /**
   * Get error statistics
   */
  getStats(minutes = 60) {
    const recentErrors = this.getRecent(minutes);

    const stats = {
      total: recentErrors.length,
      timeframe: `${minutes} minutes`,
      byStatus: {},
      byEndpoint: {},
      byMethod: {},
      timeline: []
    };

    recentErrors.forEach(error => {
      // Count by status
      stats.byStatus[error.statusCode] = (stats.byStatus[error.statusCode] || 0) + 1;

      // Count by endpoint
      stats.byEndpoint[error.url] = (stats.byEndpoint[error.url] || 0) + 1;

      // Count by method
      stats.byMethod[error.method] = (stats.byMethod[error.method] || 0) + 1;
    });

    // Get top failing endpoints
    stats.topEndpoints = Object.entries(stats.byEndpoint)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([url, count]) => ({ url, count }));

    return stats;
  }

  /**
   * Clear all errors
   */
  clear() {
    this.errors = [];
  }

  /**
   * Get total count
   */
  count() {
    return this.errors.length;
  }

  /**
   * Generate unique ID for error
   */
  generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Search errors by keyword
   */
  search(keyword) {
    const lowerKeyword = keyword.toLowerCase();
    return this.errors.filter(error => {
      return error.url.toLowerCase().includes(lowerKeyword) ||
             error.message.toLowerCase().includes(lowerKeyword) ||
             (error.requestId && error.requestId.includes(keyword));
    });
  }
}

module.exports = ErrorStore;
