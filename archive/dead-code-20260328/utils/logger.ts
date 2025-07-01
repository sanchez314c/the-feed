import log from 'electron-log';

// Configure electron-log
log.transports.file.level = 'debug';
log.transports.console.level = 'debug';

export const logger = {
  info: (message: string, ...args: unknown[]) => log.info(message, ...args),
  error: (message: string, ...args: unknown[]) => log.error(message, ...args),
  warn: (message: string, ...args: unknown[]) => log.warn(message, ...args),
  debug: (message: string, ...args: unknown[]) => log.debug(message, ...args),
};
