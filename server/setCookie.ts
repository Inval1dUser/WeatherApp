import type { CookieOptions, Response } from 'express';

/** Name of the cookie that carries the auth token (a JWT or session id). */
export const AUTH_COOKIE_NAME = 'auth_token';

const ONE_DAY_SECONDS = 60 * 60 * 24;

export interface AuthCookieOptions {
  ageInSeconds?: number; // defaults to 24 hours
  /**
   * Defaults to `true` in production only, so the cookie still works over
   */
  secure?: boolean;
  httpOnly?: boolean;
  sameSite?: 'strict' | 'lax' | 'none';
}

// The attributes a browser matches on when it overwrites or removes a cookie.
// setCookie and clearCookie share them so logout removes exactly what login set.
const baseOptions = ({
  secure,
  httpOnly = true,
  sameSite = 'strict',
}: AuthCookieOptions = {}): CookieOptions => ({
  httpOnly,
  sameSite,
  secure: sameSite === 'none' ? true : (secure ?? process.env.NODE_ENV === 'production'),
  path: '/',
});

/** Stores the auth token in an HTTP-only cookie on the response (login). */
export const setCookie = (
  res: Response,
  token: string,
  
  options: AuthCookieOptions = {},
): void => {
  const { ageInSeconds = ONE_DAY_SECONDS } = options;
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...baseOptions(options),
    maxAge: ageInSeconds * 1000, // Express expects milliseconds
  });
};

/** Removes the auth cookie (logout). Pass the same options used with `setCookie`. */
export const clearCookie = (res: Response, options: AuthCookieOptions = {}): void => {
  res.clearCookie(AUTH_COOKIE_NAME, baseOptions(options));
};
