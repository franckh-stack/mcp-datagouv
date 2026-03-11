/**
 * Logger structuré pour le serveur MCP.
 *
 * IMPORTANT : en mode STDIO, stdout est réservé au protocole JSON-RPC.
 * Tous les logs vont sur stderr.
 */

import { getConfig } from "./config.js";

const LEVELS = { debug: 0, info: 1, warn: 2, error: 3, silent: 4 } as const;
type LogLevel = keyof typeof LEVELS;

function getThreshold(): number {
  return LEVELS[getConfig().logLevel] ?? LEVELS.info;
}

function formatMsg(level: string, module: string, message: string, data?: Record<string, unknown>): string {
  const ts = new Date().toISOString();
  const base = `[${ts}] [${level.toUpperCase()}] [${module}] ${message}`;
  if (data && Object.keys(data).length > 0) {
    return `${base} ${JSON.stringify(data)}`;
  }
  return base;
}

export interface Logger {
  debug(message: string, data?: Record<string, unknown>): void;
  info(message: string, data?: Record<string, unknown>): void;
  warn(message: string, data?: Record<string, unknown>): void;
  error(message: string, data?: Record<string, unknown>): void;
}

export function createLogger(module: string): Logger {
  return {
    debug(message, data?) {
      if (getThreshold() <= LEVELS.debug) {
        console.error(formatMsg("debug", module, message, data));
      }
    },
    info(message, data?) {
      if (getThreshold() <= LEVELS.info) {
        console.error(formatMsg("info", module, message, data));
      }
    },
    warn(message, data?) {
      if (getThreshold() <= LEVELS.warn) {
        console.error(formatMsg("warn", module, message, data));
      }
    },
    error(message, data?) {
      if (getThreshold() <= LEVELS.error) {
        console.error(formatMsg("error", module, message, data));
      }
    },
  };
}
