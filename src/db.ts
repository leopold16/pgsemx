import { Pool } from 'pg';
import { registerTypes } from 'pgvector/pg';
import { Config, DbConfig } from './types';

export function makePool(dbCfg: DbConfig): Pool {
  const pool = new Pool({
    host: dbCfg.host,
    port: dbCfg.port,
    user: dbCfg.user,
    password: dbCfg.password,
    database: dbCfg.database
  });
  registerTypes(pool);
  return pool;
}

export function getPool(config: Config): Pool {
  if (config.pool) return config.pool;

  if (config.connectionString) {
    const pool = new Pool({ connectionString: config.connectionString });
    registerTypes(pool);
    return pool;
  }

  if (config.db) return makePool(config.db);

  throw new Error('Provide either config.pool, config.connectionString, or config.db');
}