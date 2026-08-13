import os
import glob
from langchain_text_splitters import RecursiveCharacterTextSplitter
from sentence_transformers import SentenceTransformer

class DocumentProcessor:
    def __init__(self, docs_dir: str = "data/research_docs", model_name: str = "all-MiniLM-L6-v2"):
        self.docs_dir = docs_dir
        self.model = SentenceTransformer(model_name)
        self.text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200,
            length_function=len,
        )

    def process_documents(self):
        """Reads all markdown files, splits them into chunks, and embeds them."""
        documents = []
        file_paths = glob.glob(os.path.join(self.docs_dir, "*.md"))
        
        for file_path in file_paths:
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
            
            chunks = self.text_splitter.split_text(content)
            
            # Embed all chunks
            embeddings = self.model.encode(chunks)
            
            file_name = os.path.basename(file_path)
            for i, chunk in enumerate(chunks):
                documents.append({
                    "source_file": file_name,
                    "content": chunk,
                    "embedding": embeddings[i].tolist()
                })
                
        return documents
