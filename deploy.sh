#!/bin/bash
# Deploy script for Mission Control Dashboard
# Builds Docker image and updates Swarm service
set -e

cd "$(dirname "$0")"

echo "==> Building image..."
docker build -t mission-control:latest .

echo "==> Updating service..."
docker service update --force mc_app

echo "==> Waiting for rollout..."
sleep 5

echo "==> Checking service..."
docker service ps mc_app --no-trunc --format "table {{.Name}} {{.CurrentState}}"

echo "==> Health check..."
curl -s -o /dev/null -w "HTTP %{http_code}\n" http://mc:3001/api/health --connect-timeout 5 || echo "Health check failed (service may still be starting)"

echo "==> Done!"
