.PHONY: db-up db-down db-logs shell migrate seed test

db-up:
	docker compose up -d postgres

db-down:
	docker compose down -v

db-logs:
	docker compose logs -f postgres

shell:
	docker compose exec postgres psql -U user -d crop_intelligence

migrate:
	python scripts/migrate.py

seed:
	python scripts/generate_dataset.py
	python scripts/seed_database.py

test:
	pytest
