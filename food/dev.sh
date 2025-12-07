#!/bin/bash
set -euo pipefail

GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

log() {
	echo -e "${BLUE}[DEV]${NC} $1"
}

warn() {
	echo -e "${YELLOW}[WARNING]${NC} $1"
}

check_error() {
	if [ $? -ne 0 ]; then
		echo -e "${RED}[ERROR]${NC} $1"
		exit 1
	fi
}

# Kill any process listening on a given TCP port (macOS-friendly)
free_port() {
	PORT="$1"
	PIDS=$(lsof -ti tcp:"${PORT}" || true)
	if [ -n "${PIDS}" ]; then
		log "Freeing port ${PORT} (killing: ${PIDS})..."
		kill -9 ${PIDS} 2>/dev/null || true
		sleep 0.5
	fi
}

show_help() {
	echo "Usage: $0 [OPTIONS]"
	echo ""
	echo "Start development environment with PostgreSQL, backend, and frontend."
	echo ""
	echo "Options:"
	echo "  --clean-db    Remove PostgreSQL volume before starting (DESTROYS ALL DATA)"
	echo "  --no-clean    Skip Bazel cache cleaning before starting"
	echo "  -h, --help    Show this help message"
	echo ""
	echo "Examples:"
	echo "  $0              # Start development environment normally"
	echo "  $0 --clean-db   # Reset database and start development environment"
	echo "  $0 --no-clean   # Start without cleaning Bazel cache"
}

RESET_DB=false
SKIP_CLEAN=false
while [[ $# -gt 0 ]]; do
	case $1 in
	--clean-db)
		RESET_DB=true
		shift
		;;
	--no-clean)
		SKIP_CLEAN=true
		shift
		;;
	-h | --help)
		show_help
		exit 0
		;;
	*)
		echo "Unknown option: $1"
		show_help
		exit 1
		;;
	esac
done

root_dir=$(realpath "$(dirname "$0")")
# Change to the directory where the script is located
cd "$root_dir"

# Check if Docker is running
if ! docker info >/dev/null 2>&1; then
	echo "Docker is not running. Please start Docker and try again."
	exit 1
fi

# Handle database reset if requested
if [ "$RESET_DB" = true ]; then
	log "Stopping and removing existing containers..."
	docker-compose down -v

	log "Removing PostgreSQL volume..."
	docker volume rm food_postgres_data 2>/dev/null || true

	log "Database reset completed."
fi

# Start PostgreSQL database
log "Starting PostgreSQL database..."
docker-compose up -d
check_error "Failed to start docker-compose services"

# Wait for database health
log "Waiting for database to be ready..."
until docker-compose exec -T postgres pg_isready -U postgres >/dev/null 2>&1; do
	sleep 1
done

# Go to monorepo root for Bazel commands
cd "$(git rev-parse --show-toplevel)"

OUTPUT_BASE=/tmp/food_ui_bazel_output
mkdir -p "$OUTPUT_BASE"

if [ "$SKIP_CLEAN" = false ]; then
	bazel --output_base="$OUTPUT_BASE" clean --expunge_async
fi

frontend_port=6173
# Start frontend
log "Starting frontend development server..."
# Ensure Vite dev server port is free
free_port "$frontend_port"
ibazel run --output_base="$OUTPUT_BASE" //food/frontend:start -- --port "$frontend_port" &
FRONTEND_PID=$!
check_error "Failed to start frontend server"

backend_port=8020
# Start backend
log "Starting backend..."
# Ensure backend port is free
free_port "$backend_port"
# Start backend in background
log "Starting FastAPI server..."
bazel run //food/backend/src/foodapp/app:run -- --reload --host 0.0.0.0 --port "$backend_port" &
BACKEND_PID=$!
check_error "Failed to start backend server"

# Access information
echo -e "\n${GREEN}=== Development environment is ready! ===${NC}"
echo -e "Frontend: ${BLUE}http://localhost:${frontend_port}${NC}"
echo -e "Backend API: ${BLUE}http://localhost:${backend_port}${NC}"
echo -e "Backend API Docs: ${BLUE}http://localhost:${backend_port}/docs${NC}"
echo -e "\nPress Ctrl+C to stop all services\n"

# Handle script termination
trap 'kill $BACKEND_PID $FRONTEND_PID; docker-compose -f '"$root_dir"'/docker-compose.yaml down' SIGINT SIGTERM

# Wait for Ctrl+C
wait
