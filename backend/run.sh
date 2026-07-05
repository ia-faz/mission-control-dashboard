# Backend
docker build -t mission-control-backend:latest /opt/mission-control/backend

# Test run (on h7net to reach postgres-global)
docker run -d \
  --name mc-backend \
  --network h7net \
  -p 3001:3001 \
  -e PGHOST=postgres-global \
  -e PGPASSWORD=h7globalPg2026! \
  -e PGDATABASE=mc_dashboard \
  -e PGUSER=h7admin \
  -e JWT_SECRET=mc-dashboard-prod-secret-2026 \
  -e NODE_ENV=production \
  -v /home/h7solucoes/.hermes/profiles:/root/.hermes/profiles:ro \
  mission-control-backend:latest
