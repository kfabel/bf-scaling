# Deployment Workflow Diagram

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        User's Browser                            │
└───────────────────────────────┬─────────────────────────────────┘
                                │
                                │ HTTP :8080
                                │
┌───────────────────────────────▼─────────────────────────────────┐
│                         Your Server                              │
│                                                                  │
│  ┌────────────────────────────────────────────────────────┐    │
│  │                 Frontend Container                      │    │
│  │                  (Nginx + React)                        │    │
│  │                                                         │    │
│  │  ├─ / ────────────► Serves React SPA                   │    │
│  │  ├─ /api/* ───────► Proxy to Backend ─────┐           │    │
│  │  └─ /bundles/* ───► Proxy to Backend ─────┤           │    │
│  └────────────────────────────────────────────┼───────────┘    │
│                                               │                 │
│  ┌────────────────────────────────────────────▼───────────┐    │
│  │              Backend Container (Nginx)                  │    │
│  │  ├─ Serves static files (/bundles, /build)            │    │
│  │  └─ Proxies PHP requests ─────┐                       │    │
│  └────────────────────────────────┼───────────────────────┘    │
│                                   │                             │
│  ┌────────────────────────────────▼───────────────────────┐    │
│  │              PHP-FPM Container                          │    │
│  │  └─ Symfony Application Logic                          │    │
│  └────────────────────────────────┬───────────────────────┘    │
│                                   │                             │
│  ┌────────────────────────────────▼───────────────────────┐    │
│  │           PostgreSQL Container                          │    │
│  │  └─ Application Database                               │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │        Private Docker Registry (Port 5000)              │    │
│  │  └─ Stores built images                                │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  All containers on internal bridge network                      │
│  Only port 8080 exposed to outside                             │
└──────────────────────────────────────────────────────────────────┘
```

## Build and Deployment Flow

```
┌─────────────────────────────────────────────────────────────────┐
│                      Local Development Machine                   │
│                                                                  │
│  1. Code Changes                                                │
│     ├─ bf-controlls/  (Symfony)                                │
│     └─ bruteforcer/   (React)                                   │
│                                                                  │
│  2. ./scripts/build.sh v1.0.0                                   │
│     ├─ Build bf-backend:v1.0.0                                  │
│     │  └─ Multi-stage: composer deps → production image         │
│     └─ Build bf-frontend:v1.0.0                                 │
│        └─ Multi-stage: npm build → nginx image                  │
│                                                                  │
│  3. docker compose -f compose.prod.yaml up (optional test)      │
│     └─ Test images locally before pushing                       │
│                                                                  │
│  4. ./scripts/push.sh v1.0.0                                    │
│     └─ Push images to your-server:5000/...                      │
│                      │                                           │
└──────────────────────┼───────────────────────────────────────────┘
                       │
                       │ HTTPS/SSH
                       │
┌──────────────────────▼───────────────────────────────────────────┐
│                      Server Registry                             │
│                                                                  │
│  Private Docker Registry (Port 5000)                            │
│  ├─ your-server:5000/bf-backend:v1.0.0                          │
│  └─ your-server:5000/bf-frontend:v1.0.0                         │
│                                                                  │
└──────────────────────┬───────────────────────────────────────────┘
                       │
                       │ docker compose pull
                       │
┌──────────────────────▼───────────────────────────────────────────┐
│                   Running Application                            │
│                                                                  │
│  5. ./scripts/deploy.sh user@server v1.0.0                      │
│     ├─ Copy compose.prod.yaml, .env.prod                        │
│     ├─ Pull images from registry                                │
│     └─ docker compose up -d                                     │
│                                                                  │
│  ✓ Application running on port 8080                             │
└──────────────────────────────────────────────────────────────────┘
```

## Request Flow

### Static Content (React App)
```
User Browser
    │
    ├──► http://server:8080/
    │         │
    │         └──► Frontend Nginx
    │                   │
    │                   └──► Serves index.html + JS/CSS
    │                           │
    └───────────────────────────┘
```

### API Requests
```
User Browser
    │
    ├──► http://server:8080/api/tasks
    │         │
    │         └──► Frontend Nginx (proxy_pass)
    │                   │
    │                   └──► Backend Nginx
    │                             │
    │                             └──► PHP-FPM (Symfony)
    │                                       │
    │                                       └──► PostgreSQL
    │                                                │
    └───────────────────────────────────────────────┘
              JSON Response flows back
```

## Network Isolation

```
┌──────────────────────────────────────────────────────────┐
│                    External World                         │
└────────────────────────┬─────────────────────────────────┘
                         │
                         │ Port 8080 (only exposed port)
                         │
┌────────────────────────▼─────────────────────────────────┐
│                Internal Docker Network                    │
│                    (bridge network)                       │
│                                                           │
│  Frontend:80  ◄──┐                                        │
│                  │                                        │
│  Backend:80   ◄──┼──► Isolated internal communication   │
│                  │                                        │
│  PHP-FPM:9000 ◄──┤                                        │
│                  │                                        │
│  Database:5432 ◄─┘                                        │
│                                                           │
│  All inter-service communication stays inside network    │
└───────────────────────────────────────────────────────────┘
```

## Comparison: Before vs After

### Before (What You Wanted to Avoid)
```
┌────────────────────────────────────────────────────┐
│ Server                                             │
│                                                    │
│ ┌──────────────────────────────┐                  │
│ │  Central Nginx (Port 80/443) │ ◄─── Problems:  │
│ │        (Traefik?)            │      - Conflicts │
│ └─────────┬────────────────────┘      - Shared   │
│           │                            config     │
│    ┌──────┴────────┐                             │
│    │               │                              │
│ ┌──▼──┐        ┌───▼──┐                          │
│ │App1 │        │ App2 │ ◄─── Dev containers      │
│ │:8001│        │:8002│      built on server     │
│ └─────┘        └──────┘                           │
└────────────────────────────────────────────────────┘
```

### After (Your New Setup)
```
┌────────────────────────────────────────────────────┐
│ Server                                             │
│                                                    │
│ ┌────────────────┐  ┌────────────────┐           │
│ │   App 1        │  │   App 2        │           │
│ │   :8080        │  │   :9090        │           │
│ │  (BF-Scaling)  │  │  (Other App)   │           │
│ │  ┌──────────┐  │  │                │           │
│ │  │Built     │  │  │                │           │
│ │  │Images    │  │  │                │           │
│ │  │From      │  │  │                │           │
│ │  │Registry  │  │  │                │           │
│ │  └──────────┘  │  │                │           │
│ └────────────────┘  └────────────────┘           │
│                                                    │
│ ✓ Isolated                                        │
│ ✓ No conflicts                                    │
│ ✓ Pre-built images                                │
│ ✓ Different ports                                 │
└────────────────────────────────────────────────────┘
```

## File Structure Impact

```
Your Repository (bf-scaling/)
│
├─ Development Files (unchanged)
│  ├─ compose.yaml            ◄─── Dev environment
│  └─ compose.override.yaml   ◄─── Dev overrides
│
└─ Production Files (NEW)
   ├─ compose.prod.yaml       ◄─── Production config
   ├─ .env.prod              ◄─── Production secrets
   ├─ docker/nginx/
   │  └─ backend.conf        ◄─── Backend nginx
   ├─ bruteforcer/
   │  ├─ Dockerfile          ◄─── Frontend build
   │  └─ nginx.conf          ◄─── Frontend + proxy
   └─ scripts/
      ├─ build.sh            ◄─── Build locally
      ├─ push.sh             ◄─── Push to registry
      └─ deploy.sh           ◄─── Deploy to server

Development: docker compose up
Production:  ./scripts/deploy.sh user@server
```

## Security Layers

```
┌──────────────────────────────────────────────────┐
│ External                                         │
│ ├─ Firewall: Only 8080 open                     │
│ └─ HTTPS: Add with existing nginx/Let's Encrypt │
└──────────────┬───────────────────────────────────┘
               │
┌──────────────▼───────────────────────────────────┐
│ Docker Network                                   │
│ ├─ Internal bridge network                      │
│ ├─ Services cannot be accessed directly         │
│ └─ Only frontend exposes port                   │
└──────────────┬───────────────────────────────────┘
               │
┌──────────────▼───────────────────────────────────┐
│ Application                                      │
│ ├─ Symfony security                             │
│ ├─ Environment-based secrets                    │
│ └─ Production optimizations                     │
└──────────────────────────────────────────────────┘
```
