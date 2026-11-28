#!/usr/bin/env node
// This script starts the server using a relative path approach
const fs = require('fs');
const path = require('path');

// Try to find the app.js file relative to the script location
const scriptDir = fs.realpathSync(__dirname);
const serverDir = path.dirname(scriptDir);
const appPath = path.join(serverDir, 'app.js');

try {
  // Check if the file exists
  if (fs.existsSync(appPath)) {
    console.log('Starting server from:', appPath);
    const app = require(appPath);
    console.log('Server module loaded successfully');
    // The app.js exports the express app and starts listening
    // If we need to keep it running, we can't exit here
    process.exit(0);
  } else {
    console.error('app.js not found at:', appPath);
    process.exit(1);
  }
} catch (err) {
  console.error('Error starting server:', err.message);
  process.exit(1);
}