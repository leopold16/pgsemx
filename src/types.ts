import type { Pool } from 'pg';

export interface DbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

export interface Config {
  openaiApiKey: string;
  db?: DbConfig;
  connectionString?: string;
  pool?: Pool;
  tableName?: string;
}

export enum SearchMode {
  Keyword = 'keyword',
  Vector = 'vector',
  Hybrid = 'hybrid'
}

export interface SearchOptions {
  mode: SearchMode;
  query: string;
  limit?: number;
  similarityThreshold?: number;
  hybridWeight?: number;
}

export interface SearchResult {
  id: number;
  text: string;
  score: number;
}