#!/usr/bin/env node

/**
 * Test script to demonstrate error parsing functionality
 * Run with: node examples/test-parser.js
 */

const ErrorParser = require('../src/errorParser');
const fs = require('fs');
const path = require('path');

console.log('=== Error Parser Test ===\n');

// Test JSON log parsing
console.log('Testing JSON log format:');
console.log('-'.repeat(50));

const jsonLogs = [
  '{"timestamp":"2025-01-15T10:30:45Z","status":500,"method":"POST","url":"/api/users","message":"Database timeout"}',
  '{"timestamp":"2025-01-15T10:31:00Z","status":503,"method":"GET","url":"/api/orders","message":"Service unavailable"}',
  '{"timestamp":"2025-01-15T10:32:00Z","status":200,"method":"GET","url":"/api/health","message":"OK"}',
];

jsonLogs.forEach(log => {
  const error = ErrorParser.parse(log);
  if (error) {
    console.log('\n✓ Error detected:');
    console.log(ErrorParser.formatError(error));
  } else {
    console.log('\n○ No error (200 OK)');
  }
});

// Test text log parsing
console.log('\n\nTesting text log format:');
console.log('-'.repeat(50));

const textLogs = [
  '[2025-01-15 10:30:45] 192.168.1.100 - "POST /api/users HTTP/1.1" 500 1234',
  '[2025-01-15 10:31:20] 192.168.1.101 - "GET /api/orders HTTP/1.1" 503 567',
  '[2025-01-15 10:33:00] 192.168.1.102 - "GET /api/health HTTP/1.1" 200 45',
];

// Temporarily change format to text
process.env.LOG_FORMAT = 'text';
const configBackup = require.cache[require.resolve('../src/config')];
delete require.cache[require.resolve('../src/config')];

textLogs.forEach(log => {
  const error = ErrorParser.parse(log);
  if (error) {
    console.log('\n✓ Error detected:');
    console.log(ErrorParser.formatError(error));
  } else {
    console.log('\n○ No error (200 OK)');
  }
});

// Restore config
require.cache[require.resolve('../src/config')] = configBackup;

console.log('\n\n=== Test Complete ===\n');
