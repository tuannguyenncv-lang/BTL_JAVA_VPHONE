#!/usr/bin/env bash
# ==============================================================================
# HỆ THỐNG VPHONE (hodo-api)
# Script tự động hoá: Build Docker Images -> Xuất file .tar -> (Tùy chọn) Deploy Server
# Cấu trúc đồng bộ theo chuẩn HoDoHNPortal (HoDoHaNoi)
#
# Cách dùng:
#   ./deploy.sh                  # Build & xuất file tar vào thư mục build/
#   ./deploy.sh --deploy         # Tự động upload & chạy trên máy chủ qua SSH
# ==============================================================================

set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="${PROJECT_DIR}/build"

# Cấu hình máy chủ từ xa (có thể ghi đè bằng biến môi trường)
REMOTE_USER="${REMOTE_USER:-hinet}"
REMOTE_HOST="${REMOTE_HOST:-192.168.1.21}"
REMOTE_PORT="${REMOTE_PORT:-1111}"
REMOTE_DEST="${REMOTE_DEST:-/home/hinet/Projects/HoDoHaNoi/HoDoApi}"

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
echo -e "${BLUE}          BẮT ĐẦU QUY TRÌNH BUILD DOCKER VPHONE (hodo-api)          ${NC}"
echo -e "${BLUE}====================================================================${NC}"
echo -e "Thư mục dự án: ${PROJECT_DIR}"

mkdir -p "${BUILD_DIR}"
cd "${PROJECT_DIR}"

# 1. Build image
echo -e "\n${YELLOW}[1/3] Đang build Docker image hodo-api:latest...${NC}"
docker compose build hodo-api

TAR_FILE="${BUILD_DIR}/hodo-api.tar"
TAR_GZ_FILE="${BUILD_DIR}/hodo-api.tar.gz"

# 2. Xuất file tar và nén
echo -e "\n${YELLOW}[2/3] Đang xuất Docker image ra thư mục build/ (${TAR_GZ_FILE})...${NC}"
docker save hodo-api:latest | gzip > "${TAR_GZ_FILE}"
cp "${TAR_GZ_FILE}" "${PROJECT_DIR}/hodo-api.tar.gz" 2>/dev/null || true

# Copy các file cấu hình triển khai vào build/
cp "${PROJECT_DIR}/docker-compose.yml" "${BUILD_DIR}/"
cp "${PROJECT_DIR}/nginx.conf" "${BUILD_DIR}/"
cp "${PROJECT_DIR}/run-on-server.sh" "${BUILD_DIR}/"
# Lưu ý quan trọng: copy vphone.db thành vphone.db.seed để KHÔNG ghi đè file vphone.db đang chạy trên server khi scp
cp "${PROJECT_DIR}/vphone.db" "${BUILD_DIR}/vphone.db.seed"
rm -f "${BUILD_DIR}/vphone.db"
chmod +x "${BUILD_DIR}/run-on-server.sh"

echo -e "${GREEN}✓ Đã đóng gói thành công vào build/: $(du -h "${TAR_GZ_FILE}" | cut -f1)${NC}"
echo -e "\n${GREEN}Danh sách các file trong thư mục build/ sẵn sàng mang lên server:${NC}"
ls -lh "${BUILD_DIR}"

# 3. (Tùy chọn) Deploy trực tiếp lên server nếu có cờ --deploy
if [ "${DO_DEPLOY}" = true ]; then
  echo -e "\n${YELLOW}[3/3] Đang kết nối SSH tới ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PORT} (chỉ cần nhập mật khẩu 1 lần)...${NC}"

  CONTROL_SOCKET="/tmp/ssh_mux_vphone_$$"
  SSH_OPTS=(-o ControlMaster=auto -o ControlPath="${CONTROL_SOCKET}" -o ControlPersist=300)

  cleanup_ssh() {
    ssh -S "${CONTROL_SOCKET}" -O exit -p "${REMOTE_PORT}" "${REMOTE_USER}@${REMOTE_HOST}" >/dev/null 2>&1 || true
    rm -f "${CONTROL_SOCKET}"
  }
  trap cleanup_ssh EXIT

  # Bước 1: Mở phiên SSH Master và tạo thư mục đích (chỉ hỏi mật khẩu duy nhất tại bước này)
  ssh "${SSH_OPTS[@]}" -p "${REMOTE_PORT}" "${REMOTE_USER}@${REMOTE_HOST}" "mkdir -p ${REMOTE_DEST}"

  # Bước 2: Upload toàn bộ file qua kết nối SSH đã xác thực (không hỏi lại mật khẩu)
  echo -e "${YELLOW}Đang upload các file triển khai lên ${REMOTE_DEST}/...${NC}"
  scp "${SSH_OPTS[@]}" -P "${REMOTE_PORT}" -r "${BUILD_DIR}"/* "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DEST}/"
  echo -e "${GREEN}✓ Đã upload xong toàn bộ file lên ${REMOTE_DEST}/${NC}"

  # Bước 3: Khởi chạy container trên server qua cùng phiên SSH (không hỏi lại mật khẩu)
  echo -e "\n${YELLOW}Đang khởi chạy dịch vụ trên server...${NC}"
  ssh "${SSH_OPTS[@]}" -p "${REMOTE_PORT}" "${REMOTE_USER}@${REMOTE_HOST}" bash -s << EOF
set -e
cd ${REMOTE_DEST}
chmod +x run-on-server.sh
./run-on-server.sh
EOF

  echo -e "\n${GREEN}====================================================================${NC}"
  echo -e "${GREEN}        CHÚC MỪNG! HỆ THỐNG ĐÃ ĐƯỢC DEPLOY LÊN SERVER THÀNH CÔNG!   ${NC}"
  echo -e "${GREEN}====================================================================${NC}"
else
  echo -e "\n${GREEN}====================================================================${NC}"
  echo -e "${GREEN}                   BUILD & ĐÓNG GÓI THÀNH CÔNG!                     ${NC}"
  echo -e "${GREEN}====================================================================${NC}"
  echo -e "Toàn bộ file triển khai đã nằm sẵn trong thư mục: ${BLUE}${BUILD_DIR}/${NC}"
  echo -e ""
  echo -e "Cách 1: Triển khai thủ công lên server:"
  echo -e "  1. Copy thư mục build lên server:"
  echo -e "     ${YELLOW}scp -P ${REMOTE_PORT} -r ${BUILD_DIR}/* ${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_DEST}/${NC}"
  echo -e "  2. Đăng nhập server và chạy:"
  echo -e "     ${YELLOW}cd ${REMOTE_DEST} && ./run-on-server.sh${NC}"
  echo -e ""
  echo -e "Cách 2: Tự động deploy chỉ bằng 1 lệnh:"
  echo -e "     ${YELLOW}./deploy.sh --deploy${NC}"
fi
