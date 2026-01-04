# BF-Scaling Production Deployment Guide

This guide explains how to build and deploy both the bf-controlls backend and bruteforcer frontend as production Docker images to your server.

## Architecture Overview

The production setup consists of:
- **Frontend (bruteforcer)**: React/Vite app served by Nginx, acts as main entry point
- **Backend (bf-controlls)**: Symfony PHP application with PHP-FPM + Nginx
- **Database**: PostgreSQL 16
- **Private Registry**: Local Docker registry for storing images

The frontend Nginx proxies API requests to the backend, providing a single entry point on one port (default: 8080).

## Why This Approach?

✅ **Avoids Traefik conflicts**: Single-port access, no shared reverse proxy needed  
✅ **No building on server**: Images built locally, pushed to registry  
✅ **No external nginx config**: Self-contained, portable deployment  
✅ **Simple deployment**: Just `docker compose up -d`  
✅ **Isolated from other apps**: Uses internal Docker network

## Prerequisites

- Docker and Docker Compose installed locally and on server
- SSH access to your server
- Port 8080 available on server (or customize with `HOST_PORT`)

## Setup Instructions

### Step 1: Setup Private Registry on Server

**On your server**, run:

```bash
# Create registry with persistent storage
docker run -d \
  -p 5000:5000 \
  --name registry \
  --restart=always \
  -v registry-data:/var/lib/registry \
  registry:2
```

**Optional: Enable registry UI for easier management**
```bash
docker run -d \
  -p 5001:8080 \
  --name registry-ui \
  --restart=always \
  -e REGISTRY_URL=http://localhost:5000 \
  joxit/docker-registry-ui:latest
```

Then access at `http://your-server:5001`

### Step 2: Configure Environment Variables

**On your local machine:**

```bash
# Copy the example environment file
cp .env.prod.example .env.prod

# Edit .env.prod with your settings
nano .env.prod
```

Update these critical values:
```bash
# Registry Configuration
REGISTRY_URL=your-server.com:5000  # or use IP: 192.168.1.100:5000
IMAGE_TAG=latest

# Database Configuration (CHANGE THESE!)
POSTGRES_DB=bruteforcer_prod
POSTGRES_USER=app
POSTGRES_PASSWORD=YourSecurePasswordHere123!

# Application Configuration (CHANGE THIS!)
APP_SECRET=YourSecretKeyHere_ChangeThis_32CharsMin

# Port Configuration
HOST_PORT=8080  # The port your app will be accessible on
```

### Step 3: Allow Insecure Registry (Local Registry Only)

Since we're using a private registry without HTTPS (for simplicity), configure Docker to allow it.

**On your local machine AND on the server**, add your registry to Docker's insecure registries:

Edit (or create) `/etc/docker/daemon.json`:
```json
{
  "insecure-registries": ["your-server.com:5000"]
}
```

Then restart Docker:
```bash
# On Linux
sudo systemctl restart docker

# On macOS
# Restart Docker Desktop from the menu
```

**Note**: For production with sensitive data, consider setting up HTTPS with Let's Encrypt.

### Step 4: Build Images Locally

```bash
# Build with default 'latest' tag
./scripts/build.sh

# Or build with a specific version tag
./scripts/build.sh v1.0.0
```

This builds both:
- `your-server.com:5000/bf-backend:latest`
- `your-server.com:5000/bf-frontend:latest`

**Test locally before pushing:**
```bash
# Test with production compose file
docker compose -f compose.prod.yaml up

# Access at http://localhost:8080
```

### Step 5: Push Images to Registry

```bash
# Push with default 'latest' tag
./scripts/push.sh

# Or push specific version
./scripts/push.sh v1.0.0
```

### Step 6: Deploy to Server

**Option A: Using deploy script (automated)**

```bash
# Deploy to server
./scripts/deploy.sh user@your-server.com

# Or with specific tag
./scripts/deploy.sh user@your-server.com v1.0.0
```

**Option B: Manual deployment**

1. Copy files to server:
```bash
scp compose.prod.yaml user@your-server.com:~/bf-scaling/
scp .env.prod user@your-server.com:~/bf-scaling/
scp -r docker user@your-server.com:~/bf-scaling/
```

2. SSH into server and deploy:
```bash
ssh user@your-server.com
cd ~/bf-scaling
docker compose -f compose.prod.yaml pull
docker compose -f compose.prod.yaml up -d
```

### Step 7: Verify Deployment

```bash
# On server, check containers are running
docker compose -f compose.prod.yaml ps

# View logs
docker compose -f compose.prod.yaml logs -f

# Check health
curl http://localhost:8080/health
```

## Accessing Your Application

- **Frontend**: `http://your-server.com:8080`
- **API**: `http://your-server.com:8080/api/*`
- **Health Check**: `http://your-server.com:8080/health`

## Management Commands

### On Server

```bash
# View logs
docker compose -f compose.prod.yaml logs -f

# View logs for specific service
docker compose -f compose.prod.yaml logs -f frontend

# Restart services
docker compose -f compose.prod.yaml restart

# Stop services
docker compose -f compose.prod.yaml down

# Update to new version
docker compose -f compose.prod.yaml pull
docker compose -f compose.prod.yaml up -d

# Database backup
docker compose -f compose.prod.yaml exec database pg_dump -U app bruteforcer_prod > backup.sql

# Access PHP container
docker compose -f compose.prod.yaml exec php sh

# Run Symfony commands
docker compose -f compose.prod.yaml exec php bin/console cache:clear
docker compose -f compose.prod.yaml exec php bin/console doctrine:migrations:migrate
```

### On Local Machine

```bash
# Build new version
./scripts/build.sh v1.1.0

# Push to registry
./scripts/push.sh v1.1.0

# Deploy to server
./scripts/deploy.sh user@your-server.com v1.1.0
```

## Using Custom Port

If port 8080 is taken, change it in `.env.prod`:

```bash
HOST_PORT=9090
```

Then redeploy.

## Updating Your Application

1. Make code changes locally
2. Build new images: `./scripts/build.sh v1.1.0`
3. Test locally: `docker compose -f compose.prod.yaml up`
4. Push to registry: `./scripts/push.sh v1.1.0`
5. Deploy to server: `./scripts/deploy.sh user@your-server.com v1.1.0`

## Alternative: Using with Existing Nginx

If you already have a main nginx on your server and want to proxy to this app:

```nginx
# In your main nginx config
server {
    listen 80;
    server_name myapp.example.com;

    location / {
        proxy_pass http://localhost:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## Securing with HTTPS (Let's Encrypt)

To add HTTPS to your existing nginx:

```bash
# Install certbot
sudo apt install certbot python3-certbot-nginx

# Get certificate
sudo certbot --nginx -d myapp.example.com

# Auto-renewal is configured automatically
```

## Troubleshooting

### Cannot push to registry
- Ensure registry is running: `docker ps | grep registry`
- Check insecure-registries in `/etc/docker/daemon.json`
- Test connectivity: `curl http://your-server:5000/v2/_catalog`

### Cannot pull images on server
- Same as above, configure insecure registries on server
- Check network connectivity: `telnet your-server 5000`

### Frontend cannot reach backend
- Check services are on same network: `docker network ls`
- Verify backend service name is 'backend' in compose file
- Check nginx config in frontend container: `docker compose exec frontend cat /etc/nginx/conf.d/default.conf`

### Database connection errors
- Verify DATABASE_URL in .env.prod matches database service config
- Check database is healthy: `docker compose -f compose.prod.yaml ps database`
- View database logs: `docker compose -f compose.prod.yaml logs database`

### Permission errors in backend
- PHP-FPM runs as www-data (uid 82)
- Check volume permissions: `docker compose exec php ls -la /var/www/html/var`
- Clear cache: `docker compose exec php bin/console cache:clear`

## Security Considerations

1. **Change default passwords**: Update `POSTGRES_PASSWORD` and `APP_SECRET`
2. **Use HTTPS**: Set up SSL certificate for production
3. **Firewall**: Only expose necessary ports (8080 or 443)
4. **Registry security**: Consider HTTPS + authentication for registry
5. **Regular updates**: Keep base images updated

## File Structure

```
bf-scaling/
├── compose.prod.yaml           # Production compose file
├── .env.prod                   # Production environment variables
├── .env.prod.example          # Template for environment variables
├── docker/
│   └── nginx/
│       └── backend.conf       # Backend nginx configuration
├── scripts/
│   ├── build.sh              # Build images locally
│   ├── push.sh               # Push images to registry
│   ├── deploy.sh             # Deploy to server
│   └── setup-registry.sh     # Setup local registry
├── bf-controlls/
│   └── docker/
│       └── php/
│           └── Dockerfile    # Backend Dockerfile (multi-stage)
└── bruteforcer/
    ├── Dockerfile            # Frontend Dockerfile (multi-stage)
    └── nginx.conf           # Frontend nginx configuration
```

## Support

If you encounter issues:
1. Check container logs: `docker compose -f compose.prod.yaml logs`
2. Verify environment variables are set correctly
3. Ensure all services are healthy: `docker compose -f compose.prod.yaml ps`
4. Test network connectivity between services

## License

[Your License Here]
