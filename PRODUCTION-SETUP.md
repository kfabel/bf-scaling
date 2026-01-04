# Production Setup Summary

## What Has Been Created

I've set up a complete production deployment system that solves your requirements:

### ✅ Problems Solved

1. **No more building on server** - Images are built locally and pushed to a private registry
2. **No Traefik conflicts** - Uses a single port (8080) with internal routing
3. **No central nginx config** - Self-contained deployment
4. **Simple deployment** - Just `docker compose -f compose.prod.yaml up -d`

### 🏗️ Architecture

```
                                    ┌─────────────────┐
                                    │  Your Server    │
                                    │  Port 8080      │
                                    └────────┬────────┘
                                             │
                                    ┌────────▼────────┐
                                    │   Frontend      │
                                    │   (Nginx)       │
                                    │   - Serves React│
                                    │   - Proxies API │
                                    └────────┬────────┘
                                             │
                              ┌──────────────┴──────────────┐
                              │                             │
                     ┌────────▼────────┐         ┌─────────▼────────┐
                     │   Backend       │         │   Database       │
                     │   (Nginx+PHP)   │         │   (PostgreSQL)   │
                     └─────────────────┘         └──────────────────┘
```

### 📁 Files Created

#### Configuration Files
- `compose.prod.yaml` - Production docker compose configuration
- `.env.prod.example` - Template for environment variables
- `docker/nginx/backend.conf` - Backend nginx configuration
- `bruteforcer/nginx.conf` - Frontend nginx configuration (with API proxy)
- `bruteforcer/Dockerfile` - Frontend production Dockerfile
- `bf-controlls/.dockerignore` - Optimize backend image build
- `bruteforcer/.dockerignore` - Optimize frontend image build

#### Scripts
- `scripts/build.sh` - Build both images locally
- `scripts/push.sh` - Push images to registry
- `scripts/deploy.sh` - Automated deployment to server
- `scripts/setup-registry.sh` - Setup local registry

#### Documentation
- `DEPLOYMENT.md` - Comprehensive deployment guide
- `QUICKSTART.md` - Quick reference for common tasks
- `Makefile` - Convenient command shortcuts

## How It Works

### 1. Image Building (Local)
```bash
./scripts/build.sh v1.0.0
```
- Builds backend (Symfony PHP-FPM) from `bf-controlls/docker/php/Dockerfile`
- Builds frontend (React + Nginx) from `bruteforcer/Dockerfile`
- Tags as `your-registry:5000/bf-backend:v1.0.0` and `bf-frontend:v1.0.0`

### 2. Registry Push (Local)
```bash
./scripts/push.sh v1.0.0
```
- Pushes both images to your private registry on the server
- Registry runs on port 5000 (internal to server)

### 3. Deployment (Server)
```bash
./scripts/deploy.sh user@your-server.com v1.0.0
```
- Copies compose files to server
- Pulls images from registry
- Starts all services with `docker compose up -d`

### 4. Runtime
- **Port 8080**: Single entry point to your application
- Frontend (Nginx) handles:
  - Static files (React app) → served directly
  - `/api/*` requests → proxied to backend
  - `/bundles/*` requests → proxied to backend
- Backend (Nginx + PHP-FPM) handles:
  - Symfony application logic
  - Database queries
- All services communicate on internal Docker network

## Key Features

### No Traefik/External Proxy Needed
- Frontend container exposes only port 8080
- Internal routing handled by frontend nginx
- No shared infrastructure with other apps

### Build Once, Deploy Anywhere
- Images built locally with all dependencies
- Server just pulls and runs
- Consistent environment across deployments

### Environment-Based Configuration
- `.env.prod` file controls all settings
- Easy to manage different environments
- Secrets stay on server, not in images

### Automatic Health Checks
- Database health check ensures backend starts only when DB is ready
- Frontend health endpoint: `http://server:8080/health`

## Getting Started

### Initial Setup (One Time)

1. **On your server**, setup the registry:
```bash
docker run -d -p 5000:5000 --name registry --restart=always \
  -v registry-data:/var/lib/registry registry:2
```

2. **On your local machine**, configure Docker to allow insecure registry:

Edit `/etc/docker/daemon.json`:
```json
{
  "insecure-registries": ["your-server.com:5000"]
}
```
Restart Docker.

3. **Configure environment**:
```bash
cp .env.prod.example .env.prod
# Edit .env.prod with your server URL, passwords, etc.
```

### Deploy Your Application

```bash
# Build images
./scripts/build.sh v1.0.0

# Test locally (optional)
docker compose -f compose.prod.yaml up

# Push to registry
./scripts/push.sh v1.0.0

# Deploy to server
./scripts/deploy.sh user@your-server.com v1.0.0
```

Your app is now running at: `http://your-server.com:8080`

## Makefile Shortcuts

For convenience, you can also use:

```bash
# Build
make build TAG=v1.0.0

# Push
make push TAG=v1.0.0

# Deploy
make deploy SERVER=user@host TAG=v1.0.0

# Test locally
make test
```

## Security Notes

### Change These Before Production!
1. `POSTGRES_PASSWORD` in `.env.prod`
2. `APP_SECRET` in `.env.prod`
3. Consider using HTTPS with Let's Encrypt

### Registry Security
The default setup uses HTTP for simplicity. For production:
- Set up HTTPS on the registry
- Add authentication
- Or use a managed registry (Docker Hub, GitHub Container Registry, etc.)

## Common Operations

### Update Application
```bash
./scripts/build.sh v1.1.0
./scripts/push.sh v1.1.0
./scripts/deploy.sh user@server.com v1.1.0
```

### View Logs (on server)
```bash
cd ~/bf-scaling
docker compose -f compose.prod.yaml logs -f
```

### Restart Application (on server)
```bash
cd ~/bf-scaling
docker compose -f compose.prod.yaml restart
```

### Backup Database (on server)
```bash
cd ~/bf-scaling
docker compose -f compose.prod.yaml exec database \
  pg_dump -U app bruteforcer_prod > backup_$(date +%Y%m%d).sql
```

## Port Configuration

Default port is 8080. To change:

1. Update `HOST_PORT` in `.env.prod`
2. Redeploy

The internal network uses:
- Frontend: port 80 (internal)
- Backend: port 80 (internal)
- PHP-FPM: port 9000 (internal)
- Database: port 5432 (internal)

Only `HOST_PORT` is exposed to the outside world.

## Troubleshooting

See `DEPLOYMENT.md` for detailed troubleshooting steps.

Quick checks:
```bash
# On server
docker compose -f compose.prod.yaml ps
docker compose -f compose.prod.yaml logs
curl http://localhost:8080/health

# Check registry
curl http://your-server:5000/v2/_catalog
```

## Next Steps

1. Read `DEPLOYMENT.md` for complete documentation
2. Setup registry on server
3. Configure `.env.prod`
4. Build and deploy!

## Benefits of This Setup

✅ **Isolated** - Won't conflict with other apps on your server  
✅ **Portable** - Same setup works on any server  
✅ **Fast** - No compilation on server  
✅ **Secure** - Images built in controlled environment  
✅ **Simple** - One command to deploy  
✅ **Maintainable** - Clear structure, easy to update  
✅ **Professional** - Production-ready configuration  

Enjoy your streamlined deployment! 🚀
