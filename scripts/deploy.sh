#!/usr/bin/env bash

# Deploy script for server
# Usage: ./scripts/deploy.sh [server] [tag]

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color


PUSH_DIR="/mnt/data/bf-scaling";
# Server configuration
SERVER=${1:-${DEPLOY_SERVER}}
TAG=${2:-${IMAGE_TAG:-latest}}

if [ -z "$SERVER" ]; then
    echo -e "${RED}Error: Server not specified${NC}"
    echo "Usage: $0 <server> [tag]"
    echo "Example: $0 user@yourserver.com v1.0.0"
    exit 1
fi

echo -e "${GREEN}Deploying to: ${SERVER}${NC}"
echo -e "${GREEN}Using tag: ${TAG}${NC}"
echo -e "${GREEN}Deploy directory: ${PUSH_DIR}${NC}"

# Copy necessary files to server
echo -e "${GREEN}Copying deployment files...${NC}"
ssh ${SERVER} "mkdir -p ${PUSH_DIR}/docker/nginx"

scp compose.prod.yaml ${SERVER}:${PUSH_DIR}/
scp .env.prod.server ${SERVER}:${PUSH_DIR}/.env
scp docker/nginx/backend.conf ${SERVER}:${PUSH_DIR}/docker/nginx/

# Deploy on server
echo -e "${GREEN}Deploying application...${NC}"
ssh ${SERVER} << EOF
    cd ${PUSH_DIR}
    export IMAGE_TAG=${TAG}
    docker compose -f compose.prod.yaml pull
    docker compose -f compose.prod.yaml up -d
    docker compose -f compose.prod.yaml ps
EOF

echo -e "${GREEN}✓ Deployment complete!${NC}"
echo ""
echo -e "${YELLOW}Application is running at: http://${SERVER}:8080${NC}"
echo ""
echo -e "${YELLOW}Useful commands on server:${NC}"
echo "  - View logs: docker compose -f compose.prod.yaml logs -f"
echo "  - Stop: docker compose -f compose.prod.yaml down"
echo "  - Restart: docker compose -f compose.prod.yaml restart"
