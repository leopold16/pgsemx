import OpenAI from 'openai';
import type { Pool } from 'pg';
import { toSql } from 'pgvector/pg';
import { Config } from './types';
import { getPool } from './db';

export class Embedder {
  private openai: OpenAI;
  private pool: Pool;
  private tableName: string;

  constructor(config: Config) {
    this.pool = getPool(config);
    this.openai = new OpenAI({ apiKey: config.openaiApiKey });
    this.tableName = config.tableName || 'documents';
  }

  async generateEmbedding(text: string): Promise<number[]> {
    const { data } = await this.openai.embeddings.create({
      model: 'text-embedding-3-small',
      input: text
    });
    return data[0].embedding;
  }

  async populateEmbeddings(opts: { batchSize?: number; concurrency?: number } = {}): Promise<void> {
    const batchSize = opts.batchSize ?? 100;
    const concurrency = Math.max(1, Math.min(16, opts.concurrency ?? 4));

    while (true) {
      const { rows } = await this.pool.query(
        `SELECT id, text FROM ${this.tableName} WHERE embedding IS NULL ORDER BY id ASC LIMIT $1`,
        [batchSize]
      );
      if (rows.length === 0) break;

      const buckets = Array.from({ length: concurrency }, () => [] as typeof rows);
      rows.forEach((r, i) => buckets[i % concurrency].push(r));

      await Promise.all(
        buckets.map(async (bucket) => {
          for (const row of bucket) {
            try {
              const emb = await this.generateEmbedding(row.text);
              await this.pool.query(
                `UPDATE ${this.tableName} SET embedding = $1 WHERE id = $2`,
                [toSql(emb), row.id]
              );
            } catch (err) {
              console.error(`Failed to generate embedding for row ${row.id}:`, err);
              throw err;
            }
          }
        })
      );
    }
  }
}