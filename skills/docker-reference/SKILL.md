---
name: Docker Reference
description: Use when building, running, debugging, or optimizing Docker containers and images for development pipelines
---

# Docker Reference

## Overview
Quick reference for Docker commands, best practices for containerization, and common debugging patterns.

**Base documentation:** https://docs.docker.com/

## When to Use
- Building Docker images for local dev or CI/CD
- Troubleshooting container runtime issues (`docker run`, `docker ps`)
- Debugging filesystem or networking issues within containers
- Optimizing Dockerfiles for build speed and image size

## Quick Reference

| Action | Command |
| :--- | :--- |
| **Build** | `docker build -t <tag> .` |
| **Run** | `docker run -it --rm -p <host>:<container> <tag>` |
| **List** | `docker ps` (running), `docker ps -a` (all) |
| **Logs** | `docker logs <container_id>` |
| **Exec** | `docker exec -it <container_id> /bin/bash` |
| **Cleanup**| `docker system prune` |

## Common Patterns

### Troubleshooting Container Issues
If a container fails to start:
1. `docker logs <container_id>` (Check stdout/stderr)
2. `docker inspect <container_id>` (Verify environment vars, volumes, ports)
3. `docker run --entrypoint /bin/sh -it <tag>` (Override entrypoint to investigate)

### Build Optimization
- Use multi-stage builds to reduce final image size.
- Order `Dockerfile` instructions from least to most frequently changed (e.g., `COPY package.json` before `COPY .`).

## Implementation
```dockerfile
# Simple Multi-stage Build Pattern
FROM node:18 AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:18-slim
WORKDIR /app
COPY --from=builder /app/dist ./dist
CMD ["node", "dist/main.js"]
```

## Common Mistakes
- **Running as root:** Always set a non-root user in Dockerfile.
- **Large images:** Not using `.dockerignore`.
- **Hardcoding configs:** Use environment variables.
