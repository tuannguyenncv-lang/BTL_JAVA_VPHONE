# ==============================================================================
# VPHONE STORE (hodo-api) - Script khởi chạy trên Windows Server (Docker Desktop)
# ==============================================================================
$ErrorActionPreference = "Stop"

Write-Host "====================================================================" -ForegroundColor Cyan
Write-Host "     KHỞI CHẠY HỆ THỐNG VPHONE (hodo-api) TRÊN WINDOWS SERVER      " -ForegroundColor Cyan
Write-Host "====================================================================" -ForegroundColor Cyan

# Kiểm tra Docker Desktop đang chạy
try {
    docker info | Out-Null
} catch {
    Write-Host "LOI: Docker Desktop chua chay hoac chua mo Docker Daemon!" -ForegroundColor Red
    Write-Host "Hay mo Docker Desktop tren Windows Server va doi trang thai 'Engine running'." -ForegroundColor Yellow
    exit 1
}

# 1. Nạp Docker image từ hodo-api.tar.gz / .tar
$tarFiles = Get-ChildItem -Filter "hodo-api*.tar*" -File -ErrorAction SilentlyContinue
if (-not $tarFiles) {
    Write-Host "Khong tim thay file .tar/.tar.gz. Bo qua buoc nap image..." -ForegroundColor Yellow
} else {
    foreach ($f in $tarFiles) {
        Write-Host "-> Dang nap Docker image tu $($f.Name)..." -ForegroundColor Yellow
        docker load -i $f.FullName
        if ($LASTEXITCODE -ne 0) { throw "docker load that bai!" }
    }
    Write-Host "OK: Da nap xong Docker image!" -ForegroundColor Green
}

# 2. Khởi tạo thư mục data & uploads (giữ nguyên dữ liệu đang chạy)
New-Item -ItemType Directory -Force -Path "data", "uploads" | Out-Null

if (-not (Test-Path "data\vphone.db")) {
    if (Test-Path "vphone.db") {
        Copy-Item "vphone.db" "data\vphone.db"
    } elseif (Test-Path "vphone.db.seed") {
        Write-Host "-> Khoi tao database lan dau tu vphone.db.seed..." -ForegroundColor Yellow
        Copy-Item "vphone.db.seed" "data\vphone.db"
    } else {
        New-Item -ItemType File -Path "data\vphone.db" | Out-Null
    }
} else {
    Write-Host "OK: Da co data\vphone.db, giu nguyen du lieu!" -ForegroundColor Green
}

if (Test-Path "uploads.seed") {
    Get-ChildItem "uploads.seed" -File | ForEach-Object {
        $dest = Join-Path "uploads" $_.Name
        if (-not (Test-Path $dest)) {
            Copy-Item $_.FullName $dest
        }
    }
}

# 3. Khởi chạy container bằng docker compose
Write-Host "`n-> Dang khoi dong container voi docker compose..." -ForegroundColor Yellow
docker compose up -d
if ($LASTEXITCODE -ne 0) { throw "docker compose up -d that bai!" }

Write-Host "`n-> Trang thai container:" -ForegroundColor Green
docker compose ps

Write-Host "`n====================================================================" -ForegroundColor Green
Write-Host "                  TRIEN KHAI HOAN TAT!                              " -ForegroundColor Green
Write-Host "====================================================================" -ForegroundColor Green
Write-Host "Web & API : http://localhost:8896"
Write-Host "Kiem tra  : curl http://localhost:8896/api/health"

