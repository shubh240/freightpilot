import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Every route needs login by default (secure by default).
 * Put @Public() on the few routes that don't: login, register, health.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
