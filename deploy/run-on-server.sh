#!/usr/bin/env bash
# ==============================================================================
# VPHONE STORE (hodo-api) - Script khởi chạy trên máy chủ (Server Deploy Helper)
# ==============================================================================
set -e

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BLUE}====================================================================${NC}"
echo -e "${BLUE}             KHỞI CHẠY HỆ THỐNG VPHONE (hodo-api) TRÊN SERVER       ${NC}"
echo -e "${BLUE}====================================================================${NC}"

# 1. Tìm và nạp file .tar hoặc .tar.gz
TAR_FILES=$(ls hodo-api*.tar* 2>/dev/null || true)

if [ -z "${TAR_FILES}" ]; then
  echo -e "${YELLOW}Không tìm thấy file .tar trong thư mục hiện tại. Bỏ qua bước nạp image...${NC}"
else
  for tar_file in ${TAR_FILES}; do
    echo -e "${YELLOW}-> Đang nạp Docker image từ ${tar_file}...${NC}"
    if [[ "$tar_file" == *.tar.gz || "$tar_file" == *.tgz ]]; then
      docker load < "${tar_file}"
    else
      docker load -i "${tar_file}"
    fi
  done
  echo -e "${GREEN}✓ Đã nạp xong tất cả Docker images!${NC}"
fi

# 2. Xử lý database data/vphone.db: KHÔNG MẤT DỮ LIỆU ĐANG CHẠY TRÊN SERVER
mkdir -p data uploads
if [ ! -f "data/vphone.db" ]; then
  if [ -f "vphone.db" ]; then
    echo -e "${YELLOW}-> Di chuyển vphone.db cũ trên server vào data/vphone.db...${NC}"
    cp vphone.db data/vphone.db
  elif [ -f "vphone.db.seed" ]; then
    echo -e "${YELLOW}-> Lần đầu triển khai: khởi tạo database từ vphone.db.seed...${NC}"
    cp vphone.db.seed data/vphone.db
  else
    touch data/vphone.db
  fi
else
  echo -e "${GREEN}✓ Đã tìm thấy data/vphone.db trên server: BẢO LƯU 100% DỮ LIỆU ĐANG CÓ!${NC}"
fi

if [ -d "uploads.seed" ]; then
  cp -rn uploads.seed/* uploads/ 2>/dev/null || true
fi

# 3. Khởi chạy container bằng docker compose
echo -e "\n${YELLOW}-> Đang khởi động dịch vụ với docker compose...${NC}"
docker compose up -d

# 4. Kiểm tra trạng thái
echo -e "\n${GREEN}-> Trạng thái container:${NC}"
docker compose ps

echo -e "\n${GREEN}====================================================================${NC}"
echo -e "${GREEN}                      TRIỂN KHAI HOÀN TẤT!                          ${NC}"
echo -e "${GREEN}====================================================================${NC}"
echo -e "Web & API  : http://localhost:8896"
echo -e "Kiểm tra   : curl http://localhost:8896/api/health"
echo -e "Webhook ACB: POST http://localhost:8896/api/payments/webhook"
