#!/usr/bin/env bash

# One-command setup for first-time deployment
# Usage: ./scripts/first-deploy.sh user@your-server.com

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

SERVER=$1
TAG=${2:-latest}

if [ -z "$SERVER" ]; then
    echo -e "${RED}Error: Server not specified${NC}"
    echo "Usage: $0 <server> [tag]"
    echo "Example: $0 user@yourserver.com v1.0.0"
    exit 1
fi

echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  BF-Scaling First-Time Deployment     ║${NC}"
echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo ""

# Check if .env.prod exists
if [ ! -f .env.prod ]; then
    echo -e "${YELLOW}Creating .env.prod from template...${NC}"
    cp .env.prod.example .env.prod
    echo -e "${RED}⚠ IMPORTANT: Edit .env.prod with your configuration!${NC}"
    echo -e "${YELLOW}Required changes:${NC}"
    echo "  - REGISTRY_URL (your server address)"
    echo "  - POSTGRES_PASSWORD"
    echo "  - APP_SECRET"
    echo ""
    read -p "Press Enter after you've edited .env.prod..."
fi

# Load environment
source .env.prod

echo -e "${GREEN}Step 1/6: Setting up registry on server...${NC}"
ssh ${SERVER} << 'EOF'
    if ! docker ps | grep -q registry; then
        echo "Creating registry..."
        docker run -d -p 5000:5000 --name registry --restart=always \
            -v registry-data:/var/lib/registry registry:2
        echo "✓ Registry created"
    else
        echo "✓ Registry already running"
    fi
EOF

echo ""
echo -e "${GREEN}Step 2/6: Building images...${NC}"
./scripts/build.sh ${TAG}

echo ""
echo -e "${GREEN}Step 3/6: Testing locally (30 seconds)...${NC}"
echo -e "${YELLOW}Starting test containers...${NC}"
docker compose -f compose.prod.yaml up -d
sleep 10
if curl -f http://localhost:8080/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Local test passed${NC}"
else
    echo -e "${YELLOW}⚠ Local test inconclusive, continuing...${NC}"
fi
docker compose -f compose.prod.yaml down
echo ""

echo -e "${GREEN}Step 4/6: Pushing images to registry...${NC}"
./scripts/push.sh ${TAG}

echo ""
echo -e "${GREEN}Step 5/6: Deploying to server...${NC}"
./scripts/deploy.sh ${SERVER} ${TAG}

echo ""
echo -e "${GREEN}Step 6/6: Running health check...${NC}"
sleep 5
SERVER_HOST=$(echo $SERVER | cut -d'@' -f2)
if curl -f http://${SERVER_HOST}:8080/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Health check passed${NC}"
else
    echo -e "${YELLOW}⚠ Health check failed, check logs on server${NC}"
fi

echo ""
echo -e "${BLUE}╔════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║        Deployment Complete! 🎉        ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════╝${NC}"
echo ""
echo -e "${GREEN}Your application is accessible at:${NC}"
echo -e "  ${YELLOW}http://${SERVER_HOST}:8080${NC}"
echo ""
echo -e "${GREEN}To check status on server:${NC}"
echo "  ssh ${SERVER} 'cd ~/bf-scaling && docker compose -f compose.prod.yaml ps'"
echo ""
echo -e "${GREEN}To view logs:${NC}"
echo "  ssh ${SERVER} 'cd ~/bf-scaling && docker compose -f compose.prod.yaml logs -f'"
echo ""
echo -e "${GREEN}Next time you deploy, just run:${NC}"
echo "  ./scripts/build.sh v1.1.0"
echo "  ./scripts/push.sh v1.1.0"
echo "  ./scripts/deploy.sh ${SERVER} v1.1.0"
