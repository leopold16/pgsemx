import 'dotenv/config';
import { SemanticSearcher, SearchMode, Embedder } from '..';

async function main(): Promise<void> {
  const cfg = {
    openaiApiKey: process.env.OPENAI_API_KEY!,
    db: {
      host: process.env.PGHOST || 'localhost',
      port: Number(process.env.PGPORT || 5432),
      user: process.env.PGUSER || 'postgres',
      password: process.env.PGPASSWORD || '',
      database: process.env.PGDATABASE || 'postgres'
    }
  };

  const embedder = new Embedder(cfg);

  const searcher = new SemanticSearcher(cfg);

  console.log('KEYWORD SEARCH:');
  console.table(await searcher.search({
    mode: SearchMode.Keyword,
    query: '"customer service" OR "help desk"',
    limit: 5
  }));

  console.log('VECTOR SEARCH:');
  console.table(await searcher.search({
    mode: SearchMode.Vector,
    query: 'how to improve user experience and satisfaction',
    similarityThreshold: 0.7,
    limit: 5
  }));

  console.log('HYBRID SEARCH:');
  console.table(await searcher.search({
    mode: SearchMode.Hybrid,
    query: 'database performance optimization techniques',
    hybridWeight: 0.4,
    similarityThreshold: 0.72,
    limit: 5
  }));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});