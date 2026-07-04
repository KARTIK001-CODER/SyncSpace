import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';

// Load env variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/syncspace'),
  JWT_SECRET: z.string().default('syncspace-dev-jwt-secret-key-12345!'),
  JWT_REFRESH_SECRET: z.string().default('syncspace-dev-jwt-refresh-secret-key-98765!'),
  FRONTEND_URL: z.string().default('http://localhost:5173'),
  NODE_ENV: z.string().default('development'),
});

export const env = envSchema.parse(process.env);
