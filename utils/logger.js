
const fs = require('fs');
const path = require('path');

class Logger {
  static logDir = path.resolve(process.cwd(), 'reports', 'logs');
  static logFile = path.join(Logger.logDir, 'automation.log');

  static ensureDir(directory = Logger.logDir) {
    fs.mkdirSync(directory, { recursive: true });
  }

  static write(level, message) {
    Logger.ensureDir();

    const timestamp = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour12: false
    });

    const logMessage =
      `[${timestamp}] [${level}] ${message}\n`;

    console.log(logMessage.trim());

    fs.appendFileSync(Logger.logFile, logMessage, 'utf8');
  }

  static info(message) {
    Logger.write('INFO', message);
  }

  static warn(message) {
    Logger.write('WARN', message);
  }

  static error(message) {
    Logger.write('ERROR', message);
  }

  static debug(message) {
    if (process.env.DEBUG === 'true') {
      Logger.write('DEBUG', message);
    }
  }
}

module.exports = Logger;
