CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE research_documents (
    id SERIAL PRIMARY KEY,
    source_file TEXT NOT NULL,
    content TEXT NOT NULL,
    embedding vector(384)
);
