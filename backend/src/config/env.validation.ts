import { z } from 'zod';

// Every env variable the app needs, with its type.
// If something is missing or wrong, the app will not start.
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000), // coerce: "4000" (string) → 4000 (number)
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