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
  // Job queue. Local Docker: redis://localhost:6379 · Upstash (prod): rediss://default:<token>@<host>:6379
  REDIS_URL: z.string().startsWith('redis', 'REDIS_URL must start with redis:// or rediss://').default('redis://localhost:6379'),
  UPLOAD_DIR: z.string().default('./uploads'), // where uploaded files are saved (local disk for now)
  // AI (Google Gemini, free key from aistudio.google.com). Optional: without a key the AI parts
  // are switched off and documents simply go to human review – the rest of the app still works.
  GOOGLE_API_KEY: z.string().min(20).optional(),
  GEMINI_MODEL: z.string().optional(), // copy the exact model name from AI Studio (a "flash" model = fast + free)
  GEMINI_FALLBACK_MODEL: z.string().optional(), // used when the main model is busy (503) – e.g. a "flash-lite" model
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
