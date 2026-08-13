import os
import json
from mcp.server.fastmcp import FastMCP
from sentence_transformers import SentenceTransformer
from pgvector.psycopg import register_vector

import sys
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '../../')))

from db.repositories.base import get_pool

mcp = FastMCP("Crop Intelligence - Research")
model = SentenceTransformer("all-MiniLM-L6-v2")

def get_connection():
    pool = get_pool()
    return pool.connection()

@mcp.tool()
def search_research(query: str, limit: int = 3) -> str:
    """Embeds query and searches vector database (pgvector) for relevant agricultural rules, diagnostic guides, and documents."""
    query_embedding = model.encode(query).tolist()
    
    results = []
    with get_connection() as conn:
        register_vector(conn)
        with conn.cursor() as cur:
            cur.execute(
                '''
                SELECT source_file, content 
                FROM research_documents 
                ORDER BY embedding <=> %s::vector 
                LIMIT %s
                ''',
                (str(query_embedding), limit)
            )
            for row in cur.fetchall():
                results.append(f"Source: {row[0]}\nContent: {row[1]}")
    
    if not results:
        return "No relevant research found."
        
    return "\n\n---\n\n".join(results)

if __name__ == "__main__":
    mcp.run()
