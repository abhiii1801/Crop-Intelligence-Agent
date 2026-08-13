import os
import psycopg
from psycopg_pool import ConnectionPool
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/crop_intelligence")

# We can initialize this once per application lifecycle
pool = None

def get_pool():
    global pool
    if pool is None:
        pool = ConnectionPool(DATABASE_URL, open=True)
    return pool

def close_pool():
    global pool
    if pool is not None:
        pool.close()
        pool = None
