import os
import glob
import psycopg
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/crop_intelligence")

def migrate():
    print(f"Connecting to {DATABASE_URL}...")
    try:
        with psycopg.connect(DATABASE_URL) as conn:
            with conn.cursor() as cur:
                # Find all SQL files in db/migrations
                migration_files = sorted(glob.glob("db/migrations/*.sql"))
                for file_path in migration_files:
                    print(f"Applying migration {file_path}...")
                    with open(file_path, "r") as f:
                        sql = f.read()
                        cur.execute(sql)
                conn.commit()
                print("Migrations applied successfully.")
    except Exception as e:
        print(f"Error applying migrations: {e}")

if __name__ == "__main__":
    migrate()
