import { CookieOptions } from 'express';

///////////////////////////////////////////////////////////////////
////////////////////// Auth Constants ////////////////////////////
///////////////////////////////////////////////////////////////////
// Cookie names and configuration options for authentication tokens.
// Access tokens expire after 15 minutes, refresh tokens after 7 days.
///////////////////////////////////////////////////////////////////

export const ACCESS_TOKEN_COOKIE = 'access_token';
export const REFRESH_TOKEN_COOKIE = 'refresh_token';

const COOKIE_SECURE = process.env.COOKIE_SECURE !== 'false';

export const ACCESS_TOKEN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: COOKIE_SECURE,
  sameSite: 'strict',
  path: '/',
  maxAge: 15 * 60 * 1000,
};

export const REFRESH_TOKEN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: COOKIE_SECURE,
  sameSite: 'strict',
  path: '/',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const CSRF_TOKEN_COOKIE = 'csrf_token';
export const CSRF_TOKEN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: false,
  secure: COOKIE_SECURE,
  sameSite: 'strict',
  path: '/',
};
