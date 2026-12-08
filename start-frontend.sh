
#!/usr/bin/env bash

set -Eeuo pipefail

PROJECT_DIR="$HOME/Документы/GitHub/SocialNetwork"
FRONTEND_DIR="$PROJECT_DIR/frontend"

PORT="${PORT:-5500}"
HOST="${HOST:-127.0.0.1}"

PID_FILE="/tmp/anetwork-frontend.pid"
LOG_FILE="/tmp/anetwork-frontend.log"

cd "$PROJECT_DIR"

# Остановка frontend
if [[ "${1:-start}" == "stop" ]]; then
    if [[ -f "$PID_FILE" ]]; then
        PID=$(cat "$PID_FILE")

        if kill -0 "$PID" 2>/dev/null; then
            kill "$PID"
            echo "Frontend остановлен."
        else
            echo "Frontend уже не запущен."
        fi

        rm -f "$PID_FILE"
    else
        echo "Frontend не запущен."
    fi

    exit 0
fi

# Проверка Python
if ! command -v python3 >/dev/null 2>&1; then
    echo "Ошибка: Python 3 не установлен."
    exit 1
fi

# Проверка папки frontend
if [[ ! -f "$FRONTEND_DIR/index.html" ]]; then
    echo "Ошибка: frontend/index.html не найден."
    exit 1
fi

# Проверка уже запущенного сервера
if [[ -f "$PID_FILE" ]]; then
    PID=$(cat "$PID_FILE")

    if kill -0 "$PID" 2>/dev/null; then
        echo "Frontend уже запущен."
        echo "Адрес: http://$HOST:$PORT/login.html"
        exit 0
    else
        rm -f "$PID_FILE"
    fi
fi

echo "======================================"
echo "      A-Network — Frontend"
echo "======================================"

# Запуск HTTP-сервера
nohup python3 -m http.server "$PORT" \
    --bind "$HOST" \
    --directory "$FRONTEND_DIR" \
    > "$LOG_FILE" 2>&1 &

PID=$!
echo "$PID" > "$PID_FILE"

# Ожидание запуска
READY=false

for attempt in $(seq 1 15); do
    if curl -fsS "http://127.0.0.1:$PORT/login.html" >/dev/null 2>&1; then
        READY=true
        break
    fi

    sleep 1
done

if [[ "$READY" != true ]]; then
    echo "Ошибка запуска frontend."
    cat "$LOG_FILE"
    kill "$PID" 2>/dev/null || true
    rm -f "$PID_FILE"
    exit 1
fi

echo ""
echo "Frontend успешно запущен!"
echo "Адрес: http://127.0.0.1:$PORT/login.html"
echo "Логи: $LOG_FILE"
echo ""
echo "Остановка: ./start-frontend.sh stop"

# Открываем сайт
if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "http://127.0.0.1:$PORT/login.html" >/dev/null 2>&1 &
fi
