import { z } from 'zod';

// Every env variable the app needs, with its type.
// If something is missing or wrong, the app will not start.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000), // coerce: "4000" (string) → 4000 (number)
  MONGODB_URI: z.string().startsWith('mongodb', 'MONGODB_URI must be a MongoDB connection string'),
  DNS_SERVERS: z.string().optional(), // e.g. "8.8.8.8,1.1.1.1" — fixes Atlas SRV lookup on some Windows networks
  FRONTEND_URL: z.url().default('http://localhost:3000'), // the only website allowed to call this API (CORS)
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'), // signs login tokens – keep it secret
  JWT_EXPIRES_IN_SECONDS: z.coerce.number().int().positive().default(86400), // 86400 s = 1 day
});

export type Env = z.infer<typeof envSchema>;

// Nest calls this once at startup with process.env
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    console.error('❌ Invalid environment variables:', z.treeifyError(result.error));
    throw new Error('Invalid environment variables — check your .env file');
  }
  return result.data;
}
