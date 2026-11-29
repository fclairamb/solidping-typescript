import type { ValidationErrorField } from './generated/models.ts';

/** Base class of every error thrown by the SDK. */
export class SolidPingError extends Error {
  constructor(message?: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'SolidPingError';
  }
}

/** The server could not be reached (DNS, refused or dropped connection...). */
export class APIConnectionError extends SolidPingError {
  constructor(message?: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'APIConnectionError';
  }
}

/** The server did not answer within `timeout` milliseconds. */
export class APITimeoutError extends APIConnectionError {
  constructor(message?: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'APITimeoutError';
  }
}

/** The API answered with an error status, carrying the API error shape. */
export class APIError extends SolidPingError {
  status: number;
  /** An open string: a code this SDK does not know is kept as is. */
  code: string | undefined;
  title: string | undefined;
  detail: string | undefined;
  /** Per-field findings of a validation error, empty otherwise. */
  fields: ValidationErrorField[];

  constructor(
    status: number,
    code?: string,
    title?: string,
    detail?: string,
    fields: ValidationErrorField[] = [],
  ) {
    super([status, code, title, detail].filter((p) => p !== undefined && p !== '').join(' - '));
    this.name = 'APIError';
    this.status = status;
    this.code = code;
    this.title = title;
    this.detail = detail;
    this.fields = fields;
  }
}

/** 401: missing, invalid or expired token. */
export class AuthenticationError extends APIError {
  constructor(...args: ConstructorParameters<typeof APIError>) {
    super(...args);
    this.name = 'AuthenticationError';
  }
}

/** 403: the token is valid but not allowed to do this. */
export class PermissionDeniedError extends APIError {
  constructor(...args: ConstructorParameters<typeof APIError>) {
    super(...args);
    this.name = 'PermissionDeniedError';
  }
}

/** 404. */
export class NotFoundError extends APIError {
  constructor(...args: ConstructorParameters<typeof APIError>) {
    super(...args);
    this.name = 'NotFoundError';
  }
}

/** 400 or 422: the request was rejected, see `fields`. */
export class ValidationError extends APIError {
  constructor(...args: ConstructorParameters<typeof APIError>) {
    super(...args);
    this.name = 'ValidationError';
  }
}

/** 409. */
export class ConflictError extends APIError {
  constructor(...args: ConstructorParameters<typeof APIError>) {
    super(...args);
    this.name = 'ConflictError';
  }
}

/** 429, after the retries. */
export class RateLimitError extends APIError {
  constructor(...args: ConstructorParameters<typeof APIError>) {
    super(...args);
    this.name = 'RateLimitError';
  }
}

const BY_STATUS: Record<number, typeof APIError> = {
  400: ValidationError,
  401: AuthenticationError,
  403: PermissionDeniedError,
  404: NotFoundError,
  409: ConflictError,
  422: ValidationError,
  429: RateLimitError,
};

/** Map an error response to an error by HTTP status, whatever the `code` is. */
export function errorFromResponse(status: number, body: unknown): APIError {
  const data = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  const text = (value: unknown): string | undefined =>
    typeof value === 'string' ? value : undefined;
  const fields = Array.isArray(data.fields)
    ? (data.fields.filter((f) => f !== null && typeof f === 'object') as ValidationErrorField[])
    : [];
  let detail = text(data.detail);
  if (detail === undefined && typeof body === 'string' && body !== '') detail = body.slice(0, 500);
  const Cls = BY_STATUS[status] ?? APIError;
  return new Cls(status, text(data.code), text(data.title), detail, fields);
}
