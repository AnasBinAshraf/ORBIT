import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.url(),
  CORS_ORIGINS: z.string().optional(),
  CLOUDINARY_CLOUD_NAME: z.string().min(1, 'CLOUDINARY_CLOUD_NAME is required'),
  CLOUDINARY_API_KEY: z.string().min(1, 'CLOUDINARY_API_KEY is required'),
  CLOUDINARY_API_SECRET: z.string().min(1, 'CLOUDINARY_API_SECRET is required'),
  VAPID_PUBLIC_KEY: z.string().min(1, 'VAPID_PUBLIC_KEY is required'),
  VAPID_PRIVATE_KEY: z.string().min(1, 'VAPID_PRIVATE_KEY is required'),
  VAPID_SUBJECT: z
    .string()
    .refine(
      (value) => value.startsWith('mailto:') || value.startsWith('https://'),
      'VAPID_SUBJECT must start with mailto: or https://',
    ),
});
// CLIENT_URL is always allowed. CORS_ORIGINS is an optional comma-separated list of extras,
// e.g. the Vite preview server (http://localhost:4173) when testing the production build.
function buildAllowedOrigins(clientUrl, extra = '') {
  const origins = [clientUrl, ...extra.split(',')]
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => new URL(value).origin);

  return [...new Set(origins)];
}
const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error('Invalid environment variables:');
  console.error(z.flattenError(result.error).fieldErrors);
  process.exit(1);
}

export const env = {
  ...result.data,
  ALLOWED_ORIGINS: buildAllowedOrigins(result.data.CLIENT_URL, result.data.CORS_ORIGINS),
};