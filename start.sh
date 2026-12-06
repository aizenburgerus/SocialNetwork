
#!/usr/bin/env bash

set -Eeuo pipefail

PROJECT_DIR="$HOME/Документы/GitHub/SocialNetwork"

cd "$PROJECT_DIR"

echo "======================================"
echo "       A-Network — запуск проекта"
echo "======================================"

# Проверяем доступность Docker
if ! docker info >/dev/null 2>&1; then
    echo "Ошибка: Docker не запущен или нет доступа."
    echo "Попробуй выполнить: sudo systemctl start docker"
    exit 1
fi

# Проверяем Docker Compose
if ! docker compose version >/dev/null 2>&1; then
    echo "Ошибка: Docker Compose недоступен."
    exit 1
fi

echo ""
echo "[1/3] Запускаем все микросервисы и базы данных..."

docker compose up -d

echo ""
echo "[2/3] Ожидаем запуска API..."

services=(
    "AuthService:5001"
    "UserService:5002"
    "PostService:5003"
    "MessagingService:5004"
)

for attempt in $(seq 1 30); do
    all_ready=true

    for service in "${services[@]}"; do
        port="${service##*:}"

        if ! curl -fsS "http://localhost:$port/health" >/dev/null 2>&1; then
            all_ready=false
        fi
    done

    if [ "$all_ready" = true ]; then
        break
    fi

    sleep 2
done

echo ""
echo "[3/3] Проверяем доступность сервисов..."

for service in "${services[@]}"; do
    name="${service%%:*}"
    port="${service##*:}"

    if curl -fsS "http://localhost:$port/health"; then
        echo ""
        echo "$name ($port): OK"
    else
        echo ""
        echo "$name ($port): НЕ ОТВЕЧАЕТ"
    fi
done

echo ""
echo "======================================"
echo "       Состояние контейнеров"
echo "======================================"

docker compose ps

echo ""
echo "Запуск завершён."
