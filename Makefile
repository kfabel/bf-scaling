.PHONY: help build push deploy test clean

# Load environment variables
include .env.prod
export

# Default target
help:
	@echo "Available commands:"
	@echo "  make build [TAG=v1.0.0]  - Build production images"
	@echo "  make push [TAG=v1.0.0]   - Push images to registry"
	@echo "  make deploy SERVER=user@host [TAG=v1.0.0] - Deploy to server"
	@echo "  make test                 - Test locally"
	@echo "  make clean                - Clean up local images"
	@echo ""
	@echo "Full workflow:"
	@echo "  make build TAG=v1.0.0 && make push TAG=v1.0.0 && make deploy SERVER=user@host TAG=v1.0.0"

build:
	@./scripts/build.sh $(TAG)

push:
	@./scripts/push.sh $(TAG)

deploy:
ifndef SERVER
	$(error SERVER is required. Usage: make deploy SERVER=user@host)
endif
	@./scripts/deploy.sh $(SERVER) $(TAG)

test:
	@echo "Starting local test environment..."
	@docker compose -f compose.prod.yaml up

stop:
	@docker compose -f compose.prod.yaml down

clean:
	@echo "Cleaning up local images..."
	@docker rmi $$(docker images -q "${REGISTRY_URL}/bf-backend") 2>/dev/null || true
	@docker rmi $$(docker images -q "${REGISTRY_URL}/bf-frontend") 2>/dev/null || true
	@echo "Done!"
