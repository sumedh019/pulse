#!/bin/bash

#########################################
# PULSE Installation Script
#########################################

echo "========================================="
echo "      PULSE INSTALLATION"
echo "========================================="

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

#########################################
# Dependency Check
#########################################

echo ""
echo "Checking dependencies..."

command -v java >/dev/null 2>&1 || {
    echo "❌ Java is not installed."
    exit 1
}

command -v node >/dev/null 2>&1 || {
    echo "❌ Node.js is not installed."
    exit 1
}

command -v npm >/dev/null 2>&1 || {
    echo "❌ npm is not installed."
    exit 1
}

command -v ffmpeg >/dev/null 2>&1 || {
    echo "❌ FFmpeg is not installed."
    exit 1
}

command -v curl >/dev/null 2>&1 || {
    echo "❌ curl is not installed."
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
    echo "❌ mediamtx.yml missing."
    exit 1
}

echo "✅ Dependencies OK"

#########################################
# Permissions
#########################################

echo ""
echo "Setting executable permissions..."

chmod +x "$PROJECT_DIR/mvnw"
chmod +x "$PROJECT_DIR/mediamtx"
chmod +x "$PROJECT_DIR/start.sh"
chmod +x "$PROJECT_DIR/stop.sh"
chmod +x "$PROJECT_DIR/restart.sh"
chmod +x "$PROJECT_DIR/status.sh"

#########################################
# Backend
#########################################

echo ""
echo "Building backend..."

cd "$PROJECT_DIR" || exit 1

./mvnw clean install

#########################################
# Frontend
#########################################

echo ""
echo "Installing frontend packages..."

cd "$PROJECT_DIR/frontend" || exit 1

npm install

#########################################
# Finished
#########################################

echo ""
echo "========================================="
echo "INSTALLATION COMPLETE"
echo "========================================="

echo ""
echo "To start the application run:"
echo ""
echo "    ./start.sh"
echo ""
echo "To check application status:"
echo ""
echo "    ./status.sh"
echo ""