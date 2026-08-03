#!/bin/bash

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

echo "✅ Dependencies OK"

#########################################
# Backend
#########################################

echo ""
echo "Building backend..."

cd "$PROJECT_DIR"

chmod +x mvnw

./mvnw clean install

#########################################
# Frontend
#########################################

echo ""
echo "Installing frontend packages..."

cd "$PROJECT_DIR/frontend"

npm install

#########################################
# Finished
#########################################

echo ""
echo "========================================="
echo "INSTALLATION COMPLETE"
echo "========================================="

echo ""
echo "Run the application using"

echo ""
echo "./start.sh"

echo ""
