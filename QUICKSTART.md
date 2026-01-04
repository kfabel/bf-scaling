# Quick Reference - Production Deployment

## Initial Setup (One Time)

### On Server
```bash
# Setup registry
docker run -d -p 5000:5000 --name registry --restart=always \
  -v registry-data:/var/lib/registry registry:2
```

### On Local Machine
```bash
# Configure environment
cp .env.prod.example .env.prod
nano .env.prod  # Update REGISTRY_URL, passwords, secrets

# Add insecure registry to Docker
# Edit /etc/docker/daemon.json:
{
  "insecure-registries": ["your-server.com:5000"]
}
# Then restart Docker
```

## Regular Deployment Workflow

```bash
# 1. Build images locally
./scripts/build.sh v1.0.0

# 2. Test locally (optional but recommended)
docker compose -f compose.prod.yaml up

# 3. Push to registry
./scripts/push.sh v1.0.0

# 4. Deploy to server
./scripts/deploy.sh user@your-server.com v1.0.0
```

## Common Commands

### On Server
```bash
cd ~/bf-scaling

# Start
docker compose -f compose.prod.yaml up -d

# Stop
docker compose -f compose.prod.yaml down

# Restart
docker compose -f compose.prod.yaml restart

# View logs
docker compose -f compose.prod.yaml logs -f

# Update
docker compose -f compose.prod.yaml pull
docker compose -f compose.prod.yaml up -d

# Status
docker compose -f compose.prod.yaml ps
```

## Access Points

- **App**: http://your-server:8080
- **API**: http://your-server:8080/api/*
- **Health**: http://your-server:8080/health

## Important Files

- `compose.prod.yaml` - Production docker compose
- `.env.prod` - Production environment variables (DO NOT COMMIT)
- `DEPLOYMENT.md` - Full documentation

## Ports Used

- 8080 (default) - Application (configurable via HOST_PORT)
- 5000 - Private Docker registry (server only)

## Troubleshooting

```bash
# View all logs
docker compose -f compose.prod.yaml logs -f

# View specific service logs
docker compose -f compose.prod.yaml logs -f frontend
docker compose -f compose.prod.yaml logs -f backend
docker compose -f compose.prod.yaml logs -f php
docker compose -f compose.prod.yaml logs -f database

# Access container shell
docker compose -f compose.prod.yaml exec php sh

# Clear Symfony cache
docker compose -f compose.prod.yaml exec php bin/console cache:clear

# Check images in registry
curl http://your-server:5000/v2/_catalog
```
