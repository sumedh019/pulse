#!/bin/bash

echo "========================================="
echo "          PULSE STATUS"
echo "========================================="
echo ""

check_process() {
    NAME=$1
    PROCESS=$2

    if pgrep -f "$PROCESS" > /dev/null
    then
        printf "%-15s : ✅ Running\n" "$NAME"
    else
        printf "%-15s : ❌ Stopped\n" "$NAME"
    fi
}

check_port() {
    PORT=$1

    if lsof -i:$PORT >/dev/null 2>&1
    then
        printf "Port %-9s : ✅ In Use\n" "$PORT"
    else
        printf "Port %-9s : ❌ Free\n" "$PORT"
    fi
}

echo "Services"

check_process "MongoDB" "mongod"
check_process "Mosquitto" "mosquitto"
check_process "MediaMTX" "mediamtx"
check_process "Backend" "PulseApplication"
check_process "Frontend" "vite"

echo ""
echo "Ports"

check_port 8080
check_port 3001
check_port 1883
check_port 8554

echo ""
echo "========================================="
