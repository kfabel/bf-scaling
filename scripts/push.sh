#!/usr/bin/env bash

# Push script for production images
# Usage: ./scripts/push.sh [tag]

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
    echo -e "${RED}Error: .env.prod not found${NC}"
    exit 1
fi

TAG=${1:-${IMAGE_TAG:-latest}}

echo -e "${GREEN}Pushing images with tag: ${TAG}${NC}"

echo -e "${GREEN}Pushing backend image...${NC}"
docker push ${REGISTRY_URL}/bf-backend:${TAG}
if [ "$TAG" != "latest" ]; then
    docker push ${REGISTRY_URL}/bf-backend:latest
fi


echo -e "${GREEN}Pushing frontend image...${NC}"
docker push ${REGISTRY_URL}/bf-frontend:${TAG}
if [ "$TAG" != "latest" ]; then
    docker push ${REGISTRY_URL}/bf-frontend:latest
fi

echo -e "${GREEN}✓ Push complete!${NC}"
echo ""
echo -e "${YELLOW}Images pushed:${NC}"
echo "  - ${REGISTRY_URL}/bf-backend:${TAG}"
echo "  - ${REGISTRY_URL}/bf-frontend:${TAG}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "  1. Deploy on server: ./scripts/deploy.sh"
