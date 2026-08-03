#!/bin/bash

echo "========================================="
echo "Stopping PULSE Project"
echo "========================================="

# Stop Spring Boot (Maven wrapper + JVM)
pkill -f "spring-boot:run"
pkill -f "com.sarvaksh.pulse.PulseApplication"

# Stop React/Vite
pkill -f "vite"
pkill -f "npm run dev"

# Stop MediaMTX
pkill -f "mediamtx"

# Remove PID files
rm -f .backend.pid .frontend.pid .mediamtx.pid

echo ""
echo "PULSE stopped successfully."
