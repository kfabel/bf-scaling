#!/usr/bin/env bash

# Build script for production images
# Usage: ./scripts/build.sh [tag]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Load environment variables
if [ -f .env.prod ]; then
    export $(grep -v '^#' .env.prod | xargs)
else
    echo -e "${YELLOW}Warning: .env.prod not found, using defaults${NC}"
    REGISTRY_URL=${REGISTRY_URL:-localhost:5000}
fi

# Get tag from argument or use 'latest'
TAG=${1:-${IMAGE_TAG:-latest}}

echo -e "${GREEN}Building production images with tag: ${TAG}${NC}"
echo -e "${YELLOW}Building for linux/amd64 platform${NC}"

# Build Backend
echo -e "${GREEN}Building backend image...${NC}"
cd bf-controlls
docker build \
    --platform linux/amd64 \
    --target production \
    --tag ${REGISTRY_URL}/bf-backend:${TAG} \
    --tag ${REGISTRY_URL}/bf-backend:latest \
    -f docker/php/Dockerfile \
    .
cd ..

# Build Frontend
echo -e "${GREEN}Building frontend image...${NC}"
cd bruteforcer
docker build \
    --platform linux/amd64 \
    --target production \
    --tag ${REGISTRY_URL}/bf-frontend:${TAG} \
    --tag ${REGISTRY_URL}/bf-frontend:latest \
    -f Dockerfile \
    .
cd ..

echo -e "${GREEN}✓ Build complete!${NC}"
echo -e "${YELLOW}Images created:${NC}"
echo "  - ${REGISTRY_URL}/bf-backend:${TAG}"
echo "  - ${REGISTRY_URL}/bf-frontend:${TAG}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "  1. Test locally: docker compose -f compose.prod.yaml up"
echo "  2. Push to registry: ./scripts/push.sh ${TAG}"
