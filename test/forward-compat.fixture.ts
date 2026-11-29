// Compiled by test/models.test.ts (and by `tsc --noEmit`): an unknown enum value (a plugin check
// type) and an unknown field must type-check, and the known values stay usable.
import type { Check } from '../src/index.ts';

export const check: Check = { uid: 'u1', type: 'x-gopher', somethingNew: 1 };
export const known: Check['type'] = 'http';
