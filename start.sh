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

[ -f "$PROJECT_DIR/mediamtx.yml" ] || {
    echo "❌ mediamtx.yml not found."
    exit 1
}

echo "✅ Dependencies OK"

#########################################
# Prevent duplicate processes
#########################################

echo ""
echo "Checking existing processes..."

pkill -f "spring-boot:run" 2>/dev/null
pkill -f "com.sarvaksh.pulse.PulseApplication" 2>/dev/null
pkill -f "vite" 2>/dev/null
pkill -f "npm run dev" 2>/dev/null
pkill -f "mediamtx" 2>/dev/null

sleep 2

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

nohup "$PROJECT_DIR/mediamtx" "$PROJECT_DIR/mediamtx.yml" \
> "$LOG_DIR/mediamtx.log" 2>&1 &

echo $! > "$PID_DIR/mediamtx.pid"

#########################################
# Wait for MediaMTX
#########################################

echo ""
echo "Waiting for MediaMTX..."

until nc -z localhost 8554 >/dev/null 2>&1
do
    sleep 1
done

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
echo "Waiting for Backend..."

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
# Open Browser
#########################################

echo ""
echo "Waiting for frontend..."

until curl -s http://localhost:3001 >/dev/null
do
    sleep 1
done

echo "Opening browser..."

xdg-open http://localhost:3001 >/dev/null 2>&1 &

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