import SolidPing from './client.ts';

export default SolidPing;
export type { Query, SolidPingOptions } from './client.ts';
export {
  APIConnectionError,
  APIError,
  APITimeoutError,
  AuthenticationError,
  ConflictError,
  NotFoundError,
  PermissionDeniedError,
  RateLimitError,
  SolidPingError,
  ValidationError,
} from './errors.ts';
export type * from './generated/models.ts';
export { VERSION } from './version.ts';
export { SolidPing };
