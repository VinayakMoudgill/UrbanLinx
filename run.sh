#!/usr/bin/env bash
# Starts MySQL (Docker), backend (:5000) and frontend (:3000).
# Ctrl+C (or ./stop.sh) stops everything.
cd "$(dirname "$0")"
ROOT="$(pwd)"

MYSQL_CONTAINER=urbanlinx-mysql
BACKEND_PORT=5000
FRONTEND_PORT=3000

red()   { printf '\033[31m%s\033[0m\n' "$*"; }
green() { printf '\033[32m%s\033[0m\n' "$*"; }
info()  { printf '\033[36m» %s\033[0m\n' "$*"; }

cleanup() {
  echo
  info "Stopping..."
  pkill -f "ts-node-dev" 2>/dev/null || true
  pkill -f "next dev" 2>/dev/null || true
  pkill -f "next-server" 2>/dev/null || true
  docker stop "$MYSQL_CONTAINER" >/dev/null 2>&1 || true
  green "Stopped."
}
trap cleanup EXIT INT TERM

kill_port() {
  local pids
  pids=$(lsof -ti tcp:"$1" 2>/dev/null || true)
  [ -n "$pids" ] && { info "Freeing port $1"; kill -9 $pids 2>/dev/null || true; }
}

# --- Pre-flight -----------------------------------------------------------
command -v docker >/dev/null || { red "Docker is not installed."; exit 1; }
docker info >/dev/null 2>&1 || { red "Docker daemon is not running (try: sudo systemctl start docker)."; exit 1; }
command -v node >/dev/null || { red "Node.js is not installed."; exit 1; }

info "Cleaning up old processes"
pkill -f "ts-node-dev" 2>/dev/null || true
pkill -f "next dev" 2>/dev/null || true
kill_port $BACKEND_PORT
kill_port $FRONTEND_PORT
rm -f backend.log frontend.log

# --- MySQL ----------------------------------------------------------------
if docker ps -a --format '{{.Names}}' | grep -q "^${MYSQL_CONTAINER}$"; then
  info "Starting MySQL container"
  docker start "$MYSQL_CONTAINER" >/dev/null
else
  info "Creating MySQL container (first run, downloads mysql:8 image)"
  docker run -d --name "$MYSQL_CONTAINER" \
    -e MYSQL_ROOT_PASSWORD=root -e MYSQL_DATABASE=urbanlinx \
    -p 3307:3306 mysql:8 >/dev/null || { red "Could not create MySQL container."; exit 1; }
fi

printf 'Waiting for MySQL'
for i in $(seq 1 60); do
  if docker exec "$MYSQL_CONTAINER" mysqladmin ping -uroot -proot --silent >/dev/null 2>&1; then
    echo; green "MySQL ready on :3307"; break
  fi
  printf '.'; sleep 2
  [ "$i" = 60 ] && { echo; red "MySQL did not start."; docker logs --tail 20 "$MYSQL_CONTAINER"; exit 1; }
done

# --- Backend --------------------------------------------------------------
cd "$ROOT/backend"
[ -f .env ] || cat > .env <<'EOF'
PORT=5000
NODE_ENV=development
DB_HOST=127.0.0.1
DB_PORT=3307
DB_NAME=urbanlinx
DB_USER=root
DB_PASSWORD=root
JWT_ACCESS_SECRET=dev_access_secret_change_me
JWT_REFRESH_SECRET=dev_refresh_secret_change_me
CLIENT_URL=http://localhost:3000

# Chatbot (Google Gemini) - free key at https://aistudio.google.com/apikey
GEMINI_API_KEY=
EOF
grep -q '^GEMINI_API_KEY=.\+' .env || printf '\033[33m! GEMINI_API_KEY is empty in backend/.env - the chatbot will reply "not configured".\n  Get a free key at https://aistudio.google.com/apikey\033[0m\n'
[ -d node_modules ] || { info "Installing backend dependencies"; npm install; }

USER_COUNT=$(docker exec "$MYSQL_CONTAINER" mysql -uroot -proot -N -e "SELECT COUNT(*) FROM urbanlinx.users" 2>/dev/null || echo 0)
if [ "${USER_COUNT:-0}" = "0" ]; then
  info "Seeding database"
  npm run seed || { red "Seed failed."; exit 1; }
fi

info "Starting backend"
npm run dev > "$ROOT/backend.log" 2>&1 &

printf 'Waiting for backend'
for i in $(seq 1 40); do
  if curl -sf "http://localhost:$BACKEND_PORT/health" >/dev/null 2>&1; then
    echo; green "Backend ready on :$BACKEND_PORT"; break
  fi
  printf '.'; sleep 1
  [ "$i" = 40 ] && { echo; red "Backend failed to start. Log:"; tail -30 "$ROOT/backend.log"; exit 1; }
done

# --- Frontend -------------------------------------------------------------
cd "$ROOT/frontend"
[ -f .env.local ] || echo "NEXT_PUBLIC_API_URL=http://localhost:5000/api" > .env.local
[ -d node_modules ] || { info "Installing frontend dependencies"; npm install; }
rm -rf .next   # stale build cache causes "Cannot find module './NN.js'" errors

info "Starting frontend"
npm run dev > "$ROOT/frontend.log" 2>&1 &

printf 'Waiting for frontend'
for i in $(seq 1 90); do
  if curl -sf -o /dev/null "http://localhost:$FRONTEND_PORT/"; then
    echo; green "Frontend ready on :$FRONTEND_PORT"; break
  fi
  printf '.'; sleep 1
  [ "$i" = 90 ] && { echo; red "Frontend failed to start. Log:"; tail -30 "$ROOT/frontend.log"; exit 1; }
done

cd "$ROOT"
echo
echo "================================================"
green "  UrbanLinx is running"
echo "  Frontend : http://localhost:$FRONTEND_PORT"
echo "  Backend  : http://localhost:$BACKEND_PORT/api"
echo "  Logs     : backend.log, frontend.log"
echo
echo "  Admin    : admin@urbanlinx.local    / admin123"
echo "  Vendor   : ravi@urbanlinx.local     / vendor123"
echo "  Customer : customer@urbanlinx.local / customer123"
echo
echo "  Chatbot  : click the chat button (bottom-right) on any page"
echo
echo "  Press Ctrl+C to stop everything (or run ./stop.sh)"
echo "================================================"

wait
