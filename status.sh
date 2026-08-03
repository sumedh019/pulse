#!/bin/bash

#########################################
# PULSE Status Script
#########################################

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "========================================="
echo "          PULSE STATUS"
echo "========================================="
echo ""

check_process() {
    NAME=$1
    PROCESS=$2

    if pgrep -f "$PROCESS" >/dev/null
    then
        printf "%-15s : ✅ Running\n" "$NAME"
    else
        printf "%-15s : ❌ Stopped\n" "$NAME"
    fi
}

check_port() {
    PORT=$1

    if command -v ss >/dev/null 2>&1; then
        if ss -ltn | grep -q ":$PORT "; then
            printf "Port %-9s : ✅ Listening\n" "$PORT"
        else
            printf "Port %-9s : ❌ Closed\n" "$PORT"
        fi
    else
        if lsof -i:"$PORT" >/dev/null 2>&1; then
            printf "Port %-9s : ✅ Listening\n" "$PORT"
        else
            printf "Port %-9s : ❌ Closed\n" "$PORT"
        fi
    fi
}

echo "Services"

check_process "MongoDB" "mongod"
check_process "Mosquitto" "mosquitto"
check_process "MediaMTX" "mediamtx"

if pgrep -f "spring-boot:run" >/dev/null || \
   pgrep -f "PulseApplication" >/dev/null
then
    printf "%-15s : ✅ Running\n" "Backend"
else
    printf "%-15s : ❌ Stopped\n" "Backend"
fi

check_process "Frontend" "vite"

echo ""
echo "Ports"

check_port 8080
check_port 3001
check_port 1883
check_port 8554
check_port 8889

echo ""
echo "Configuration"

if [ -f "$PROJECT_DIR/mediamtx.yml" ]; then
    echo "MediaMTX Config : ✅ Found"
else
    echo "MediaMTX Config : ❌ Missing"
fi

echo ""
echo "========================================="