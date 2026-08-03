#!/bin/bash

#########################################
# PULSE Restart Script
#########################################

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "========================================="
echo "        RESTARTING PULSE"
echo "========================================="

echo ""
echo "Stopping PULSE..."

if ! "$PROJECT_DIR/stop.sh"; then
    echo "❌ Failed to stop PULSE."
    exit 1
fi

sleep 3

echo ""
echo "Starting PULSE..."

if ! "$PROJECT_DIR/start.sh"; then
    echo "❌ Failed to start PULSE."
    exit 1
fi

echo ""
echo "========================================="
echo "      PULSE RESTARTED SUCCESSFULLY"
echo "========================================="