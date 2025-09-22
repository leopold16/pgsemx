import 'dotenv/config';
import { SemanticSearcher, SearchMode, Embedder } from '..';

async function main(): Promise<void> {
  const cfg = {
    openaiApiKey: process.env.OPENAI_API_KEY!,
    connectionString: process.env.DATABASE_URL!
  };

  const embedder = new Embedder(cfg);

  const searcher = new SemanticSearcher(cfg);

  console.log('KEYWORD SEARCH:');
  console.table(await searcher.search({
    mode: SearchMode.Keyword,
    query: '"product documentation" OR "user manual"',
    limit: 5
  }));

  console.log('VECTOR SEARCH:');
  console.table(await searcher.search({
    mode: SearchMode.Vector,
    query: 'how to optimize database performance',
    similarityThreshold: 0.7,
    limit: 5
  }));

  console.log('HYBRID SEARCH:');
  console.table(await searcher.search({
    mode: SearchMode.Hybrid,
    query: 'best practices for application security',
    hybridWeight: 0.4,
    similarityThreshold: 0.72,
    limit: 5
  }));

  process.exit(0);
}

main().catch((e) => {
  console.error('Neon example failed:', e);
  process.exit(1);
});