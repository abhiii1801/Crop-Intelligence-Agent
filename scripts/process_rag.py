import sys
import os
import psycopg
from pgvector.psycopg import register_vector
from dotenv import load_dotenv

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from ml.rag.document_processor import DocumentProcessor

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/crop_intelligence")

def main():
    print("Initializing document processor...")
    processor = DocumentProcessor()
    
    print("Processing documents...")
    documents = processor.process_documents()
    print(f"Generated {len(documents)} document chunks.")
    
    print("Connecting to database to store embeddings...")
    with psycopg.connect(DATABASE_URL) as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            # Clear existing data
            cur.execute("TRUNCATE TABLE research_documents RESTART IDENTITY")
            
            for doc in documents:
                cur.execute(
                    "INSERT INTO research_documents (source_file, content, embedding) VALUES (%s, %s, %s)",
                    (doc["source_file"], doc["content"], doc["embedding"])
                )
        conn.commit()
    print("Stored all documents successfully in research_documents.")

if __name__ == "__main__":
    main()
