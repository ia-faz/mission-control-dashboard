# Mission Control Dashboard

Web dashboard for monitoring and orchestrating Hermes multi-agent profiles.

## Stack

- **Backend:** Fastify + WebSocket + PostgreSQL
- **Frontend:** React 19 + Vite 8 + Tailwind 4 + Recharts
- **Auth:** JWT (bcrypt + jsonwebtoken)
- **Deploy:** Docker Swarm + Traefik + Let's Encrypt

## Features

- Agent monitoring (online/offline, model, provider)
- Real-time updates via WebSocket
- Kanban task management (integrated with Hermes state.db)
- Log viewer with per-profile filtering
- Global search across agents, sessions, and logs
- User management
- Charts and statistics
- Audit log

## Quick Deploy

```bash
# Build and deploy
./deploy.sh
```

## Manual Deploy

```bash
# Build
docker build -t mission-control:latest .

# Deploy stack
docker stack deploy -c stack.yml mc

# Update after changes
docker build -t mission-control:latest .
docker service update --force mc_app
```

## Environment Variables

| Variable | Description |
|----------|-------------|
| `PGHOST` | PostgreSQL host (default: postgres-global) |
| `PGPASSWORD` | PostgreSQL password |
| `PGDATABASE` | Database name (default: mc_dashboard) |
| `PGUSER` | Database user (default: h7admin) |
| `JWT_SECRET` | JWT signing secret |
| `NODE_ENV` | Environment (production/development) |
| `PORT` | HTTP port (default: 3001) |

## API Endpoints

```
POST   /api/auth/login        Login
GET    /api/auth/me            Current user
PUT    /api/auth/password      Change password
GET    /api/agents             List agents
GET    /api/agents/:name       Agent details
GET    /api/stats              Dashboard statistics
GET    /api/logs               Recent logs
GET    /api/logs/:profile      Profile logs
GET    /api/tasks              Kanban tasks
PATCH  /api/tasks/:id          Update task status
GET    /api/search?q=...       Global search
GET    /api/users              List users
POST   /api/users              Create user
DELETE /api/users/:id          Delete user
GET    /api/audit              Audit log
GET    /api/health             Health check
WS     /ws                     WebSocket events
```

## Default Credentials

```
Username: admin
Password: admin
```

**Change the default password immediately after first login!**
