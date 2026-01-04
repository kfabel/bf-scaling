# BF-Scaling Application

Production-ready deployment configuration for the BF-Scaling application, consisting of:
- **bf-controlls**: Symfony backend API
- **bruteforcer**: React frontend application

## 🚀 Quick Start

### First Time Setup

```bash
# 1. Configure your environment
cp .env.prod.example .env.prod
nano .env.prod  # Update REGISTRY_URL, passwords, APP_SECRET

# 2. Configure Docker for insecure registry (both local and server)
# Edit /etc/docker/daemon.json:
{
  "insecure-registries": ["your-server.com:5000"]
}
# Then restart Docker

# 3. Run the automated first deployment
./scripts/first-deploy.sh user@your-server.com
```

That's it! Your application will be running at `http://your-server.com:8080`

### Subsequent Deployments

```bash
./scripts/build.sh v1.1.0
./scripts/push.sh v1.1.0
./scripts/deploy.sh user@your-server.com v1.1.0
```

Or use Make:
```bash
make build TAG=v1.1.0 && make push TAG=v1.1.0 && make deploy SERVER=user@host TAG=v1.1.0
```

## 📚 Documentation

- **[PRODUCTION-SETUP.md](PRODUCTION-SETUP.md)** - Overview and architecture explanation
- **[ARCHITECTURE.md](ARCHITECTURE.md)** - Visual diagrams and workflow
- **[DEPLOYMENT.md](DEPLOYMENT.md)** - Complete deployment guide with troubleshooting
- **[QUICKSTART.md](QUICKSTART.md)** - Quick reference for common commands

## 🏗️ Architecture

Single port entry (8080) with internal routing:
- Frontend Nginx serves React app and proxies API calls to backend
- Backend Nginx + PHP-FPM handles Symfony application
- PostgreSQL database
- All services on isolated Docker network

See [ARCHITECTURE.md](ARCHITECTURE.md) for visual diagrams.

## 📁 Project Structure

```
bf-scaling/
├── bf-controlls/           # Symfony backend
│   ├── src/
│   ├── docker/
│   │   └── php/
│   │       └── Dockerfile  # Multi-stage PHP production image
│   └── ...
├── bruteforcer/            # React frontend
│   ├── src/
│   ├── Dockerfile         # Multi-stage React + Nginx image
│   ├── nginx.conf         # Frontend nginx with API proxy
│   └── ...
├── docker/
│   └── nginx/
│       └── backend.conf   # Backend nginx configuration
├── scripts/
│   ├── build.sh          # Build images
│   ├── push.sh           # Push to registry
│   ├── deploy.sh         # Deploy to server
│   ├── first-deploy.sh   # Automated first deployment
│   └── setup-registry.sh # Setup local registry
├── compose.yaml          # Development compose
├── compose.prod.yaml     # Production compose
├── .env.prod.example     # Environment template
├── Makefile             # Command shortcuts
└── README.md            # This file
```

## 🛠️ Development

For local development, use the standard compose files:

```bash
docker compose up
```

This uses volume mounts and development settings.

## 🚢 Production Deployment

Production uses pre-built images from your private registry:

```bash
# Build and test locally
./scripts/build.sh v1.0.0
docker compose -f compose.prod.yaml up  # Test

# Deploy to server
./scripts/push.sh v1.0.0
./scripts/deploy.sh user@server.com v1.0.0
```

## 🔑 Key Features

- ✅ **No Traefik conflicts** - Single port, self-contained
- ✅ **Build locally** - No compilation on server
- ✅ **Private registry** - Your images, your server
- ✅ **Simple deployment** - One command
- ✅ **Isolated** - Won't interfere with other apps
- ✅ **Production-ready** - Security headers, optimized builds

## 📊 Management

### On Server

```bash
cd ~/bf-scaling

# Status
docker compose -f compose.prod.yaml ps

# Logs
docker compose -f compose.prod.yaml logs -f

# Restart
docker compose -f compose.prod.yaml restart

# Stop
docker compose -f compose.prod.yaml down

# Update
docker compose -f compose.prod.yaml pull
docker compose -f compose.prod.yaml up -d
```

### Health Check

```bash
curl http://your-server:8080/health
```

### Database Backup

```bash
docker compose -f compose.prod.yaml exec database \
  pg_dump -U app bruteforcer_prod > backup.sql
```

## 🔒 Security Checklist

Before going to production:

- [ ] Change `POSTGRES_PASSWORD` in `.env.prod`
- [ ] Change `APP_SECRET` in `.env.prod`
- [ ] Use a version tag (not `latest`) for deployments
- [ ] Set up HTTPS (use existing nginx or Let's Encrypt)
- [ ] Configure firewall to only expose necessary ports
- [ ] Consider HTTPS + auth for Docker registry
- [ ] Review and test backup procedures

## 🐛 Troubleshooting

### Cannot push to registry
```bash
# Check registry is running on server
ssh user@server 'docker ps | grep registry'

# Test connectivity
curl http://your-server:5000/v2/_catalog

# Verify insecure-registries in /etc/docker/daemon.json
```

### Application not accessible
```bash
# Check all services are running
ssh user@server 'cd ~/bf-scaling && docker compose -f compose.prod.yaml ps'

# View logs
ssh user@server 'cd ~/bf-scaling && docker compose -f compose.prod.yaml logs'

# Test health endpoint
curl http://your-server:8080/health
```

### Database connection errors
```bash
# Check DATABASE_URL matches in .env.prod
# Verify database is healthy
docker compose -f compose.prod.yaml ps database
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for detailed troubleshooting.

## 🤝 Contributing

1. Make changes locally
2. Test with development compose: `docker compose up`
3. Test with production compose: `docker compose -f compose.prod.yaml up`
4. Deploy: `./scripts/build.sh && ./scripts/push.sh && ./scripts/deploy.sh`

## 📝 License

[Your License Here]

## 📞 Support

For issues or questions:
1. Check [DEPLOYMENT.md](DEPLOYMENT.md) troubleshooting section
2. View logs: `docker compose -f compose.prod.yaml logs`
3. Check service health: `docker compose -f compose.prod.yaml ps`

---

**Need help?** Start with [PRODUCTION-SETUP.md](PRODUCTION-SETUP.md) for an overview, then [ARCHITECTURE.md](ARCHITECTURE.md) for diagrams, then [DEPLOYMENT.md](DEPLOYMENT.md) for detailed instructions.
