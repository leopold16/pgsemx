# Semantic Search TypeScript Library

A production-ready TypeScript library for semantic search using PostgreSQL, pgvector, and OpenAI embeddings.

## Features

- **Keyword Search**: PostgreSQL full-text search with `websearch_to_tsquery`
- **Vector Search**: Semantic similarity using pgvector and OpenAI embeddings
- **Hybrid Search**: Combines keyword and vector search with weighted scoring
- **Type-safe**: Full TypeScript support with strict typing
- **Production-ready**: Minimal dependencies, error handling, connection pooling

## Prerequisites

- Node.js v20+
- TypeScript v5+
- PostgreSQL v15+ with pgvector extension (or Neon database)
- OpenAI API key

## Installation

```bash
npm install
```

## Database Setup

### Option 1: Your Existing Table
Replace `your_table` with your actual table name:

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Add search columns to your existing table
ALTER TABLE your_table
  ADD COLUMN IF NOT EXISTS embedding vector(1536),
  ADD COLUMN IF NOT EXISTS text_search tsvector
    GENERATED ALWAYS AS (to_tsvector('english', your_text_column)) STORED;

-- Create indexes
CREATE INDEX IF NOT EXISTS your_table_embedding_hnsw_idx
  ON your_table USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

CREATE INDEX IF NOT EXISTS your_table_text_search_idx
  ON your_table USING GIN (text_search);
```

### Option 2: New Table
```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create new table for documents
CREATE TABLE documents (
  id bigserial PRIMARY KEY,
  text text NOT NULL,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

-- Add search columns
ALTER TABLE documents
  ADD COLUMN embedding vector(1536),
  ADD COLUMN text_search tsvector
    GENERATED ALWAYS AS (to_tsvector('english', text)) STORED;

-- Create indexes
CREATE INDEX documents_embedding_hnsw_idx
  ON documents USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

CREATE INDEX documents_text_search_idx
  ON documents USING GIN (text_search);
```

## Configuration

### Option 1: Neon Database (Recommended)
```bash
# .env
OPENAI_API_KEY=sk-...
DATABASE_URL=postgresql://username:password@ep-example.us-east-2.aws.neon.tech/dbname?sslmode=require
```

### Option 2: Traditional PostgreSQL
```bash
# .env
OPENAI_API_KEY=sk-...
PGHOST=localhost
PGPORT=5432
PGDATABASE=yourdb
PGUSER=youruser
PGPASSWORD=yourpass
```

## Usage

### Basic Setup

```typescript
import { SemanticSearcher, SearchMode, Embedder } from 'semantic-search-lib';

// Option 1: With Neon connection string
const config = {
  openaiApiKey: process.env.OPENAI_API_KEY!,
  connectionString: process.env.DATABASE_URL!
};

// Option 2: With traditional PostgreSQL
const config = {
  openaiApiKey: process.env.OPENAI_API_KEY!,
  db: {
    host: process.env.PGHOST!,
    port: Number(process.env.PGPORT!),
    user: process.env.PGUSER!,
    password: process.env.PGPASSWORD!,
    database: process.env.PGDATABASE!
  }
};

const searcher = new SemanticSearcher(config);
```

### Search Examples

```typescript
// Keyword search - good for exact terms, boolean queries
const keywordResults = await searcher.search({
  mode: SearchMode.Keyword,
  query: '"customer support" OR "help desk"',
  limit: 5
});

// Vector search - good for semantic similarity
const vectorResults = await searcher.search({
  mode: SearchMode.Vector,
  query: 'how to improve user experience',
  similarityThreshold: 0.7,
  limit: 5
});

// Hybrid search - combines both approaches
const hybridResults = await searcher.search({
  mode: SearchMode.Hybrid,
  query: 'database performance optimization',
  hybridWeight: 0.4, // 0.4 = more weight on keyword, 0.6 on vector
  similarityThreshold: 0.72,
  limit: 5
});
```

## Development

```bash
# Build the project
npm run build

# Run the example
npm run start

# Clean build artifacts
npm run clean
```

## Architecture

- `src/types.ts`: TypeScript interfaces and enums
- `src/db.ts`: Database connection and pgvector type registration
- `src/embedder.ts`: OpenAI embedding generation and batch processing
- `src/searcher.ts`: Search implementation (keyword, vector, hybrid)
- `src/index.ts`: Clean exports for the library

## License

MIT