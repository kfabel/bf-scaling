#!/usr/bin/env bash

# Setup script for local Docker registry
# Usage: ./scripts/setup-registry.sh

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

REGISTRY_NAME="local-registry"
REGISTRY_PORT=${REGISTRY_PORT:-5000}

echo -e "${GREEN}Setting up local Docker registry...${NC}"

if docker ps --format '{{.Names}}' | grep -q "^${REGISTRY_NAME}$"; then
    echo -e "${YELLOW}Registry is already running${NC}"
    exit 0
fi

if docker ps -a --format '{{.Names}}' | grep -q "^${REGISTRY_NAME}$"; then
    echo -e "${YELLOW}Starting existing registry...${NC}"
    docker start ${REGISTRY_NAME}
else
    echo -e "${GREEN}Creating new registry...${NC}"
    docker run -d \
        -p ${REGISTRY_PORT}:5000 \
        --name ${REGISTRY_NAME} \
        --restart=always \
        -v registry-data:/var/lib/registry \
        registry:2
fi

echo -e "${GREEN}✓ Registry is running!${NC}"
echo ""
echo -e "${YELLOW}Registry URL: localhost:${REGISTRY_PORT}${NC}"
echo ""
echo -e "${YELLOW}To configure your .env.prod:${NC}"
echo "  REGISTRY_URL=localhost:${REGISTRY_PORT}"
echo ""
echo -e "${YELLOW}To stop the registry:${NC}"
echo "  docker stop ${REGISTRY_NAME}"
echo ""
echo -e "${YELLOW}To remove the registry:${NC}"
echo "  docker stop ${REGISTRY_NAME} && docker rm ${REGISTRY_NAME}"
