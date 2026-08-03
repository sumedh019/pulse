#!/bin/bash

#########################################
# PULSE Stop Script
#########################################

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
PID_DIR="$PROJECT_DIR/pids"

echo "========================================="
echo "Stopping PULSE Project"
echo "========================================="

echo ""
echo "Stopping Backend..."

pkill -f "spring-boot:run" 2>/dev/null
pkill -f "com.sarvaksh.pulse.PulseApplication" 2>/dev/null

echo "Stopping Frontend..."

pkill -f "vite" 2>/dev/null
pkill -f "npm run dev" 2>/dev/null

echo "Stopping MediaMTX..."

pkill -f "mediamtx" 2>/dev/null

echo "Stopping FFmpeg..."

pkill -f "ffmpeg" 2>/dev/null

sleep 2

echo ""
echo "Removing PID files..."

rm -f "$PID_DIR/backend.pid"
rm -f "$PID_DIR/frontend.pid"
rm -f "$PID_DIR/mediamtx.pid"

echo ""
echo "========================================="
echo "      PULSE STOPPED SUCCESSFULLY"
echo "========================================="