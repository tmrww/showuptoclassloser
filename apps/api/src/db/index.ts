import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.js';

const host = process.env.DATABASE_URL;

export const pool = new Pool({
  host,
  port: Number(process.env.DATABASE_PORT) || 5432,
  database: process.env.DATABASE_NAME || 'postgres',
  user: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASS,
  ssl: host?.includes('supabase') ? { rejectUnauthorized: false } : undefined,
}).on('error', (e) => console.error('Postgres pool error:', e));

export const db = drizzle(pool, { schema });
