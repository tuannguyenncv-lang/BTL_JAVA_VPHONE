#!/usr/bin/env bash
# ==============================================================================
# HỆ THỐNG VPHONE (hodo-api) - DEPLOY SERVER 2
# Script tự động hoá: Build Docker Images -> Xuất file .tar.gz -> Deploy taipc@10.232.127.115
#
# Cách dùng:
#   ./deploy/deploy2.sh                  # Build & xuất file tar vào thư mục build/
#   ./deploy/deploy2.sh --deploy         # Tự động upload & chạy trên taipc@10.232.127.115
# ==============================================================================

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

DEPLOY_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "${DEPLOY_DIR}/.." && pwd)"
BUILD_DIR="${PROJECT_DIR}/build"

# Cấu hình máy chủ đích Windows Server (có thể ghi đè bằng biến môi trường)
REMOTE_USER="${REMOTE_USER:-taipc}"
REMOTE_HOST="${REMOTE_HOST:-10.232.127.115}"
REMOTE_PORT="${REMOTE_PORT:-22}"
REMOTE_DEST="${REMOTE_DEST:-C:/Users/tai02/VPhone}"

DO_DEPLOY=false

for arg in "$@"; do
  case "$arg" in
    --deploy|-d)
      DO_DEPLOY=true
      ;;
    --help|-h)
      echo "Cách dùng: $0 [--deploy]"
      exit 0
      ;;
    *)
      ;;
  esac
done

echo -e "${BLUE}====================================================================${NC}"
echo -e "${BLUE}       BẮT ĐẦU QUY TRÌNH BUILD DOCKER VPHONE (SERVER 2)             ${NC}"
echo -e "${BLUE}====================================================================${NC}"
echo -e "Thư mục dự án: ${PROJECT_DIR}"
echo -e "Máy chủ đích:  ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PORT} -> ${REMOTE_DEST}"

mkdir -p "${BUILD_DIR}"
cd "${PROJECT_DIR}"

# 1. Build image bằng deploy/docker-compose.yml
echo -e "\n${YELLOW}[1/3] Đang build Docker image hodo-api:latest (Client + Java API)...${NC}"
docker compose -f "${DEPLOY_DIR}/docker-compose.yml" build hodo-api

TAR_GZ_FILE="${BUILD_DIR}/hodo-api.tar.gz"

# 2. Xuất file tar.gz và các file triển khai ra thư mục build/
echo -e "\n${YELLOW}[2/3] Đang xuất Docker image ra thư mục build/ (${TAR_GZ_FILE})...${NC}"
docker save hodo-api:latest | gzip > "${TAR_GZ_FILE}"

cp "${DEPLOY_DIR}/docker-compose.yml" "${BUILD_DIR}/"
cp "${DEPLOY_DIR}/nginx.conf" "${BUILD_DIR}/"
cp "${DEPLOY_DIR}/run-on-server.sh" "${BUILD_DIR}/"
cp "${DEPLOY_DIR}/run-on-winserver.ps1" "${BUILD_DIR}/"
# Copy data/vphone.db thành vphone.db.seed để KHÔNG ghi đè DB đang chạy trên server
cp "${PROJECT_DIR}/data/vphone.db" "${BUILD_DIR}/vphone.db.seed"
mkdir -p "${BUILD_DIR}/uploads.seed"
cp -rn "${PROJECT_DIR}/storage/uploads/"* "${BUILD_DIR}/uploads.seed/" 2>/dev/null || true
chmod +x "${BUILD_DIR}/run-on-server.sh"

echo -e "${GREEN}✓ Đã đóng gói thành công vào build/: $(du -h "${TAR_GZ_FILE}" | cut -f1)${NC}"
echo -e "\n${GREEN}Danh sách các file trong thư mục build/ sẵn sàng mang lên server:${NC}"
ls -lh "${BUILD_DIR}"

# 3. (Tùy chọn) Deploy trực tiếp lên server nếu có cờ --deploy
if [ "${DO_DEPLOY}" = true ]; then
  echo -e "\n${YELLOW}[3/3] Đang kết nối SSH tới ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PORT}...${NC}"

  CONTROL_SOCKET="/tmp/ssh_mux_vphone2_$$"
  SSH_OPTS=(-o ControlMaster=auto -o ControlPath="${CONTROL_SOCKET}" -o ControlPersist=300)

  cleanup_ssh() {
    ssh -S "${CONTROL_SOCKET}" -O exit -p "${REMOTE_PORT}" "${REMOTE_USER}@${REMOTE_HOST}" >/dev/null 2>&1 || true
    rm -f "${CONTROL_SOCKET}"
  }
  trap cleanup_ssh EXIT

  ssh "${SSH_OPTS[@]}" -p "${REMOTE_PORT}" "${REMOTE_USER}@${REMOTE_HOST}" "powershell -NoProfile -Command \"New-Item -ItemType Directory -Force -Path '${REMOTE_DEST}' | Out-Null\""

  echo -e "${YELLOW}Đang upload các file triển khai lên ${REMOTE_DEST}/...${NC}"
  scp "${SSH_OPTS[@]}" -P "${REMOTE_PORT}" -r "${BUILD_DIR}"/* "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DEST}/"
  echo -e "${GREEN}✓ Đã upload xong toàn bộ file lên ${REMOTE_DEST}/${NC}"

  echo -e "\n${YELLOW}Đang khởi chạy Docker Desktop container trên Windows Server...${NC}"
  ssh "${SSH_OPTS[@]}" -p "${REMOTE_PORT}" "${REMOTE_USER}@${REMOTE_HOST}" "powershell -NoProfile -ExecutionPolicy Bypass -Command \"Set-Location '${REMOTE_DEST}'; .\run-on-winserver.ps1\""

  echo -e "\n${GREEN}====================================================================${NC}"
  echo -e "${GREEN}   CHÚC MỪNG! ĐÃ DEPLOY THÀNH CÔNG LÊN ${REMOTE_USER}@${REMOTE_HOST}!  ${NC}"
  echo -e "${GREEN}====================================================================${NC}"
else
  echo -e "\n${GREEN}====================================================================${NC}"
  echo -e "${GREEN}                   BUILD & ĐÓNG GÓI THÀNH CÔNG!                     ${NC}"
  echo -e "${GREEN}====================================================================${NC}"
  echo -e "Toàn bộ file triển khai đã nằm sẵn trong thư mục: ${BLUE}${BUILD_DIR}/${NC}"
  echo -e "Deploy tự động lên server 2: ${YELLOW}./deploy/deploy2.sh --deploy${NC}"
fi

