// Assembles the RAG and vector search course. Facts: pgvector 1.0.0 (2026-12-08), the HNSW paper, RRF (SIGIR 2009) and the Lucene BM25 defaults, December 2026.
const COURSE = {
  id: 'rag',
  title: 'RAG and Vector Search',
  short: 'RAG',
  subtitle: 'Embeddings, indexes, hybrid search and evaluation',
  tagline: 'Go below the "add a vector database" demo: what embeddings encode, how HNSW and IVF find neighbours, how chunking, hybrid search and reranking decide what the model reads, and how to evaluate and ship it on pgvector.',
  level: 'For developers · knows basic RAG and SQL · goes deeper than the AI Engineering course',
  // Brand mark: three dots linked, one of them circled (a nearest neighbour).
  icon: 'M5 6a2 2 0 1 0 0.01 0 M19 8a2 2 0 1 0 0.01 0 M8 19a2 2 0 1 0 0.01 0 M7 6.5l10 1 M18 10l-8 7 M15 13a5 5 0 1 0 0.01 0',
  outcomes: [
    'Explain what an embedding encodes, compare cosine, dot product and L2, and know when normalising matters',
    'Chunk documents with fixed, recursive, heading-based, semantic and parent-child strategies, and spot their failure modes',
    'Tune IVF and HNSW indexes (lists, probes, m, ef_construction, ef_search) against recall, speed and memory, and shrink them with quantisation',
    'Handle filters, updates and deletes, and fuse BM25 with vectors using reciprocal rank fusion',
    'Rerank with a cross-encoder, rewrite weak questions, and measure everything with recall@k, MRR, nDCG and faithfulness',
    'Run pgvector in Postgres: operators, operator classes, EXPLAIN, settings, sizing, freshness and prompt-injection defences'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [RV1, RV2, RV3, RV4]
};
