import pino, { type Logger } from "pino";

let logger: Logger = pino({ level: "silent" });

export function createLogger(level = "info"): Logger {
  logger = pino(
    {
      level,
      transport:
        level === "silent"
          ? undefined
          : {
              target: "pino-pretty",
              options: { colorize: false, translateTime: "SYS:HH:MM:ss" },
            },
    },
  );
  return logger;
}

export function getLogger(): Logger {
  return logger;
}
