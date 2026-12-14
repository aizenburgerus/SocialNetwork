#!/usr/bin/env bash

set -Eeuo pipefail

PROJECT_DIR="$HOME/Документы/GitHub/SocialNetwork"

cd "$PROJECT_DIR"

echo "======================================"
echo "       A-Network — запуск проекта"
echo "======================================"

# Проверка Docker
if ! docker info >/dev/null 2>&1; then
    echo "Ошибка: Docker не запущен или нет доступа."
    echo "Попробуй: sudo systemctl start docker"
    exit 1
fi

# Проверка Docker Compose
if ! docker compose version >/dev/null 2>&1; then
    echo "Ошибка: Docker Compose недоступен."
    exit 1
fi

echo ""
echo "[1/4] Запускаем все контейнеры..."

docker compose up -d

echo ""
echo "[2/4] Ожидаем готовности API..."

services=(
    "AuthService:5001"
    "UserService:5002"
    "PostService:5003"
    "MessagingService:5004"
)

all_ready=false

for attempt in $(seq 1 60); do
    all_ready=true

    for service in "${services[@]}"; do
        port="${service##*:}"

        if ! curl -fsS --max-time 2 \
            "http://localhost:$port/health" >/dev/null 2>&1; then
            all_ready=false
            break
        fi
    done

    if [ "$all_ready" = true ]; then
        break
    fi

    echo "Ожидание запуска... ($attempt/60)"
    sleep 2
done

echo ""
echo "[3/4] Проверяем доступность микросервисов..."

failed=false

for service in "${services[@]}"; do
    name="${service%%:*}"
    port="${service##*:}"

    if response=$(curl -fsS --max-time 3 \
        "http://localhost:$port/health" 2>/dev/null); then
        echo "[OK] $name (порт $port)"
        echo "     $response"
    else
        echo "[ОШИБКА] $name (порт $port) не отвечает"
        failed=true
    fi
done

echo ""
echo "[4/4] Состояние контейнеров..."

docker compose ps

echo ""
echo "======================================"

if [ "$failed" = true ]; then
    echo "   A-Network запущен не полностью!"
    echo "======================================"
    echo ""
    echo "Последние логи контейнеров:"
    docker compose logs --tail=40
    exit 1
fi

echo "   A-Network успешно запущен!"
echo "======================================"

echo ""
echo "API:"
echo "AuthService:      http://localhost:5001"
echo "UserService:      http://localhost:5002"
echo "PostService:      http://localhost:5003"
echo "MessagingService: http://localhost:5004"

echo ""
echo "Swagger UI:"
echo "AuthService:      http://localhost:5001/api-docs"
echo "UserService:      http://localhost:5002/api-docs"
echo "PostService:      http://localhost:5003/api-docs"
echo "MessagingService: http://localhost:5004/api-docs"

echo ""
echo "RabbitMQ Management:"
echo "http://localhost:15672"

echo ""
echo "Запуск завершён."

