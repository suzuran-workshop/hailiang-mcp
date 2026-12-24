export class HailiangError extends Error {
  constructor(
    message: string,
    public readonly code?: string,
    public readonly retryable = false,
  ) {
    super(message);
    this.name = "HailiangError";
  }
}

export class ConfigError extends HailiangError {
  constructor(message: string) {
    super(message, "CONFIG_ERROR", false);
    this.name = "ConfigError";
  }
}

export class ApiError extends HailiangError {
  constructor(message: string, code?: string, retryable = false) {
    super(message, code, retryable);
    this.name = "ApiError";
  }
}

/** HTTP 层或下游异常，可有限次重试。 */
export class TransportError extends HailiangError {
  constructor(message: string) {
    super(message, "TRANSPORT_ERROR", true);
    this.name = "TransportError";
  }
}
