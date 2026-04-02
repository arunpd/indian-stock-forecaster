#!/bin/bash
# StockSeer - Indian Market Forecaster
# Start both backend and frontend servers

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo -e "${CYAN}${BOLD}"
echo "  ╔═══════════════════════════════════════════╗"
echo "  ║   StockSeer - Indian Market Forecaster    ║"
echo "  ║   Powered by Google TimesFM               ║"
echo "  ╚═══════════════════════════════════════════╝"
echo -e "${NC}"

# Backend setup
echo -e "${GREEN}[1/3]${NC} Setting up Python backend..."
cd "$PROJECT_DIR/backend"
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate
pip install -q fastapi uvicorn yfinance pandas numpy pydantic python-dateutil 2>/dev/null

# Frontend setup
echo -e "${GREEN}[2/3]${NC} Setting up frontend..."
cd "$PROJECT_DIR/frontend"
if [ ! -d "node_modules" ]; then
    npm install --silent 2>/dev/null
fi

# Start servers
echo -e "${GREEN}[3/3]${NC} Starting servers..."
echo ""

# Start backend in background
cd "$PROJECT_DIR/backend"
source venv/bin/activate
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!

# Start frontend
cd "$PROJECT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo -e "${CYAN}${BOLD}Servers running:${NC}"
echo -e "  Backend API:  ${GREEN}http://localhost:8000${NC}"
echo -e "  Frontend:     ${GREEN}http://localhost:3000${NC}"
echo ""
echo -e "  Press ${BOLD}Ctrl+C${NC} to stop both servers"
echo ""

# Cleanup on exit
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
