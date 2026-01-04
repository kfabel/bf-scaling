#!/usr/bin/env bash

# Script to configure Docker daemon for insecure registry
# Usage: sudo ./scripts/configure-docker.sh your-server.com:5000

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

REGISTRY_URL=$1

if [ -z "$REGISTRY_URL" ]; then
    echo -e "${RED}Error: Registry URL not specified${NC}"
    echo "Usage: sudo $0 <registry-url>"
    echo "Example: sudo $0 your-server.com:5000"
    exit 1
fi

if [ "$EUID" -ne 0 ]; then 
    echo -e "${RED}Error: This script must be run as root${NC}"
    echo "Usage: sudo $0 $REGISTRY_URL"
    exit 1
fi

DAEMON_JSON="/etc/docker/daemon.json"
BACKUP_FILE="/etc/docker/daemon.json.backup.$(date +%Y%m%d_%H%M%S)"

echo -e "${GREEN}Configuring Docker for insecure registry: ${REGISTRY_URL}${NC}"

# Backup existing file
if [ -f "$DAEMON_JSON" ]; then
    echo -e "${YELLOW}Backing up existing daemon.json to ${BACKUP_FILE}${NC}"
    cp "$DAEMON_JSON" "$BACKUP_FILE"
    
    # Check if insecure-registries already exists
    if grep -q "insecure-registries" "$DAEMON_JSON"; then
        echo -e "${YELLOW}Found existing insecure-registries configuration${NC}"
        
        # Check if our registry is already there
        if grep -q "$REGISTRY_URL" "$DAEMON_JSON"; then
            echo -e "${GREEN}✓ Registry already configured!${NC}"
            exit 0
        fi
        
        echo -e "${YELLOW}Adding ${REGISTRY_URL} to existing list${NC}"
        # Use jq if available, otherwise manual edit needed
        if command -v jq &> /dev/null; then
            TEMP_FILE=$(mktemp)
            jq ".\"insecure-registries\" += [\"$REGISTRY_URL\"]" "$DAEMON_JSON" > "$TEMP_FILE"
            mv "$TEMP_FILE" "$DAEMON_JSON"
        else
            echo -e "${RED}Error: jq not installed. Please manually add ${REGISTRY_URL} to insecure-registries in ${DAEMON_JSON}${NC}"
            exit 1
        fi
    else
        echo -e "${YELLOW}Adding insecure-registries section${NC}"
        # Use jq if available
        if command -v jq &> /dev/null; then
            TEMP_FILE=$(mktemp)
            jq ". + {\"insecure-registries\": [\"$REGISTRY_URL\"]}" "$DAEMON_JSON" > "$TEMP_FILE"
            mv "$TEMP_FILE" "$DAEMON_JSON"
        else
            echo -e "${RED}Error: jq not installed. Please manually add the following to ${DAEMON_JSON}:${NC}"
            echo '{
  "insecure-registries": ["'$REGISTRY_URL'"]
}'
            exit 1
        fi
    fi
else
    echo -e "${YELLOW}Creating new daemon.json${NC}"
    mkdir -p /etc/docker
    cat > "$DAEMON_JSON" << EOF
{
  "insecure-registries": ["$REGISTRY_URL"]
}
EOF
fi

echo -e "${GREEN}✓ Configuration updated${NC}"
echo ""
echo -e "${YELLOW}Content of ${DAEMON_JSON}:${NC}"
cat "$DAEMON_JSON"
echo ""

# Detect OS and restart Docker
echo -e "${YELLOW}Restarting Docker daemon...${NC}"
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo -e "${YELLOW}macOS detected. Please restart Docker Desktop manually from the menu.${NC}"
elif systemctl --version &> /dev/null; then
    systemctl restart docker
    echo -e "${GREEN}✓ Docker daemon restarted${NC}"
elif service docker status &> /dev/null; then
    service docker restart
    echo -e "${GREEN}✓ Docker daemon restarted${NC}"
else
    echo -e "${YELLOW}Unable to restart Docker automatically. Please restart Docker manually.${NC}"
fi

echo ""
echo -e "${GREEN}✓ Docker configured for registry: ${REGISTRY_URL}${NC}"
echo ""
echo -e "${YELLOW}To verify:${NC}"
echo "  docker info | grep -A5 'Insecure Registries'"
