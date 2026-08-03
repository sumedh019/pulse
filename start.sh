#!/bin/bash

#########################################
# PULSE Startup Script
#########################################

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

LOG_DIR="$PROJECT_DIR/logs"
PID_DIR="$PROJECT_DIR/pids"

mkdir -p "$LOG_DIR"
mkdir -p "$PID_DIR"

echo "========================================="
echo "         PULSE STARTUP"
echo "========================================="

#########################################
# Dependency Check
#########################################

echo ""
echo "Checking dependencies..."

command -v java >/dev/null 2>&1 || {
    echo "❌ Java not installed."
    exit 1
}

command -v node >/dev/null 2>&1 || {
    echo "❌ Node.js not installed."
    exit 1
}

command -v npm >/dev/null 2>&1 || {
    echo "❌ npm not installed."
    exit 1
}

[ -f "$PROJECT_DIR/mvnw" ] || {
    echo "❌ Maven Wrapper missing."
    exit 1
}

[ -f "$PROJECT_DIR/mediamtx" ] || {
    echo "❌ MediaMTX executable missing."
    exit 1
}

echo "✅ Dependencies OK"

#########################################
# Start MongoDB
#########################################

echo ""
echo "Starting MongoDB..."

sudo systemctl start mongod 2>/dev/null || \
sudo systemctl start mongodb 2>/dev/null

#########################################
# Start Mosquitto
#########################################

echo ""
echo "Starting Mosquitto..."

sudo systemctl start mosquitto

#########################################
# Start MediaMTX
#########################################

echo ""
echo "Starting MediaMTX..."

nohup "$PROJECT_DIR/mediamtx" \
> "$LOG_DIR/mediamtx.log" 2>&1 &

echo $! > "$PID_DIR/mediamtx.pid"

#########################################
# Start Backend
#########################################

echo ""
echo "Starting Backend..."

cd "$PROJECT_DIR"

nohup ./mvnw spring-boot:run \
> "$LOG_DIR/backend.log" 2>&1 &

echo $! > "$PID_DIR/backend.pid"

#########################################
# Wait for Backend
#########################################

echo ""
echo "Waiting for backend..."

until curl -s http://localhost:8080 >/dev/null
do
    sleep 2
done

#########################################
# Start Frontend
#########################################

echo ""
echo "Starting Frontend..."

cd "$PROJECT_DIR/frontend"

nohup npm run dev \
> "$LOG_DIR/frontend.log" 2>&1 &

echo $! > "$PID_DIR/frontend.pid"

#########################################
# Done
#########################################

echo ""
echo "========================================="
echo "      PULSE STARTED SUCCESSFULLY"
echo "========================================="

echo ""

echo "Backend   : http://localhost:8080"
echo "Frontend  : http://localhost:3001"

echo ""

echo "Logs"

echo "  logs/backend.log"

echo "  logs/frontend.log"

echo "  logs/mediamtx.log"

echo ""

echo "========================================="
