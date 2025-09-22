import type { Pool } from 'pg';
import { toSql } from 'pgvector/pg';
import { Config, SearchMode, SearchOptions, SearchResult } from './types';
import { getPool } from './db';
import { Embedder } from './embedder';

export class SemanticSearcher {
  private pool: Pool;
  private embedder: Embedder;
  private tableName: string;

  constructor(config: Config) {
    this.pool = getPool(config);
    this.embedder = new Embedder({ ...config, pool: this.pool });
    this.tableName = config.tableName || 'documents';
  }

  async search(opts: SearchOptions): Promise<SearchResult[]> {
    const mode = opts.mode;
    const query = opts.query;
    const limit = opts.limit ?? 10;
    const weight = Math.min(1, Math.max(0, opts.hybridWeight ?? 0.5));
    const simThresh = Math.min(1, Math.max(0, opts.similarityThreshold ?? 0.7));

    const client = await this.pool.connect();
    try {
      if (mode === SearchMode.Keyword) {
        const sql = `
          WITH q AS (SELECT websearch_to_tsquery('english', $1) AS tsq)
          SELECT id, text, ts_rank_cd(text_search, q.tsq) AS score
          FROM ${this.tableName}, q
          WHERE text_search @@ q.tsq
          ORDER BY score DESC
          LIMIT $2;
        `;
        const { rows } = await client.query(sql, [query, limit]);
        return rows;
      }

      if (mode === SearchMode.Vector) {
        const emb = await this.embedder.generateEmbedding(query);
        const sql = `
          SELECT id, text, (1 - (embedding <=> $1)) AS score
          FROM ${this.tableName}
          WHERE (embedding <=> $1) < $2
          ORDER BY embedding <=> $1 ASC
          LIMIT $3;
        `;
        const { rows } = await client.query(sql, [toSql(emb), 1 - simThresh, limit]);
        return rows;
      }

      const emb = await this.embedder.generateEmbedding(query);
      const sql = `
        WITH
        q AS (SELECT websearch_to_tsquery('english', $1) AS tsq),
        kw AS (
          SELECT id, text,
                 ts_rank_cd(text_search, q.tsq) AS kw_score,
                 NULL::float AS vec_score
          FROM ${this.tableName}, q
          WHERE text_search @@ q.tsq
          ORDER BY kw_score DESC
          LIMIT $2
        ),
        vec AS (
          SELECT id, text,
                 NULL::float AS kw_score,
                 (1 - (embedding <=> $3)) AS vec_score
          FROM ${this.tableName}
          WHERE (embedding <=> $3) < $4
          ORDER BY embedding <=> $3 ASC
          LIMIT $2
        ),
        unioned AS (
          SELECT * FROM kw
          UNION ALL
          SELECT * FROM vec
        )
        SELECT id, text,
               (COALESCE(kw_score, 0) * $5) + (COALESCE(vec_score, 0) * (1 - $5)) AS score
        FROM unioned
        ORDER BY score DESC
        LIMIT $2;
      `;
      const { rows } = await client.query(sql, [
        query,
        limit,
        toSql(emb),
        1 - simThresh,
        weight
      ]);
      return rows;
    } catch (err) {
      console.error('Search query failed:', err);
      throw err;
    } finally {
      client.release();
    }
  }
}