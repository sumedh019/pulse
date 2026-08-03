#!/bin/bash

echo "========================================="
echo "Starting PULSE Project"
echo "========================================="

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "[1/4] Starting Mosquitto..."
sudo systemctl start mosquitto

echo "[2/4] Starting MediaMTX..."
"$PROJECT_DIR/mediamtx" > "$PROJECT_DIR/mediamtx.log" 2>&1 &
MEDIAMTX_PID=$!

echo "[3/4] Starting Spring Boot Backend..."
cd "$PROJECT_DIR"
nohup ./mvnw spring-boot:run > backend.log 2>&1 &
BACKEND_PID=$!

echo "[4/4] Starting React Frontend..."
cd "$PROJECT_DIR/frontend"
nohup npm run dev > frontend.log 2>&1 &
FRONTEND_PID=$!

echo $MEDIAMTX_PID > .mediamtx.pid
echo $BACKEND_PID > .backend.pid
echo $FRONTEND_PID > .frontend.pid

echo ""
echo "========================================="
echo "PULSE Started Successfully"
echo "========================================="
echo "Frontend : http://localhost:3001"
echo "Backend  : http://localhost:8080"
