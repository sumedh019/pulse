#!/bin/bash

echo "========================================="
echo "        Starting PULSE Project"
echo "========================================="

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "[1/4] Starting Mosquitto..."
sudo systemctl start mosquitto

echo ""
echo "[2/4] Starting MediaMTX..."
cd "$PROJECT_DIR/mediamtx"
./mediamtx > "$PROJECT_DIR/mediamtx.log" 2>&1 &
MEDIAMTX_PID=$!

echo ""
echo "[3/4] Starting Spring Boot Backend..."
cd "$PROJECT_DIR"
mvn spring-boot:run > backend.log 2>&1 &
BACKEND_PID=$!

echo ""
echo "[4/4] Starting React Frontend..."
cd "$PROJECT_DIR/frontend"
npm run dev > frontend.log 2>&1 &
FRONTEND_PID=$!

echo $MEDIAMTX_PID > "$PROJECT_DIR/.mediamtx.pid"
echo $BACKEND_PID > "$PROJECT_DIR/.backend.pid"
echo $FRONTEND_PID > "$PROJECT_DIR/.frontend.pid"

echo ""
echo "========================================="
echo "PULSE Started Successfully"
echo "========================================="
echo ""
echo "Frontend : http://localhost:5173"
echo "Backend  : http://localhost:8080"
echo ""