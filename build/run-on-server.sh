#!/usr/bin/env bash
# ==============================================================================
# VPHONE STORE (hodo-api) - Script khởi chạy trên máy chủ (Server Deploy Helper)
# Tương tự cấu trúc hệ thống HoDoHaNoi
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

# 2. Xử lý database vphone.db: ĐẢM BẢO KHÔNG MẤT DỮ LIỆU ĐANG CHẠY TRÊN SERVER
if [ ! -f "vphone.db" ]; then
  if [ -f "vphone.db.seed" ]; then
    echo -e "${YELLOW}-> Lần đầu triển khai: khởi tạo database ban đầu từ vphone.db.seed...${NC}"
    cp vphone.db.seed vphone.db
  else
    echo -e "${YELLOW}-> Khởi tạo file vphone.db rỗng để container mount...${NC}"
    touch vphone.db
  fi
else
  echo -e "${GREEN}✓ Đã tìm thấy vphone.db trên server: BẢO LƯU 100% DỮ LIỆU ĐANG CÓ, tuyệt đối không ghi đè!${NC}"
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
echo -e "Kiểm tra   : curl http://localhost:8896/api/info"
