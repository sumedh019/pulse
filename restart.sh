#!/bin/bash

echo "========================================="
echo "         RESTARTING PULSE"
echo "========================================="

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "Stopping PULSE..."

"$PROJECT_DIR/stop.sh"

sleep 3

echo ""
echo "Starting PULSE..."

"$PROJECT_DIR/start.sh"

echo ""
echo "========================================="
echo "      RESTART COMPLETE"
echo "========================================="
