const isProduction = process.env.NODE_ENV === 'production';
export const jwtSecret = process.env.JWT_SECRET || (isProduction ? '' : 'development-secret-change-me');

if (isProduction && jwtSecret.length < 32) {
  throw new Error('Set JWT_SECRET to a random value with at least 32 characters in production.');
}
