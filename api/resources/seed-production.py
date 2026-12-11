#!/usr/bin/env python3
import json
import os
import sqlite3

BASE_DIR = "/home/pc/Documents/sources/thaidv/BTL_JAVA_VPHONE"
DB_PATH = os.path.join(BASE_DIR, "data", "vphone.db")


def main():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()

    # Clear target CMS tables cleanly before seeding fresh cohesive dataset
    for tbl in [
        "thuong_hieu",
        "nha_cung_cap",
        "san_pham",
        "phieu_nhap",
        "don_hang",
        "lich_hen",
        "bai_viet",
        "thu_muc",
        "tep_tin",
        "cau_hinh",
    ]:
        cur.execute(f"DELETE FROM {tbl}")

    # =========================================================================
    # 1. BRANDS (4 Flagship Categories)
    # =========================================================================
    brands = [
        (
            "brand-iphone",
            "Apple iPhone",
            "iPhone 17 Series / Pro Max VN/A",
            "iphone",
            "/assets/images/product_iphone_titanium_1794800168385.jpg",
            1,
        ),
        (
            "brand-samsung",
            "Samsung Galaxy",
            "Galaxy S26 Ultra / Z Fold 7 SSVN",
            "samsung",
            "/assets/images/product_galaxy_ultra_1794800168724.jpg",
            1,
        ),
        (
            "brand-android",
            "Xiaomi & Flagship",
            "Xiaomi 15 Ultra Leica / OPPO Find X8",
            "android",
            "/assets/images/product_android_leica_1794800169600.jpg",
            1,
        ),
        (
            "brand-accessories",
            "Phụ kiện Tinh tuyển",
            "Trạm GaN 140W, MagSafe, Âm thanh Hi-Res",
            "accessories",
            "/assets/images/product_gan_charger_1794800169757.jpg",
            1,
        ),
    ]
    cur.executemany(
        "INSERT INTO thuong_hieu (ma, ten_thuong_hieu, mo_ta_ngan, ma_danh_muc, anh_dai_dien, hien_thi) VALUES (?, ?, ?, ?, ?, ?)",
        brands,
    )

    # =========================================================================
    # 2. SUPPLIERS (7 Realistic Distributors)
    # =========================================================================
    suppliers = [
        (
            "sup-apple-vn",
            "NCC-001",
            "Công ty TNHH Apple Việt Nam",
            "Nguyễn Minh Tuấn",
            "0901234567",
            "b2b@apple-vn-partner.vn",
            "Tòa nhà Deutsches Haus, 33 Lê Duẩn, Quận 1, TP.HCM",
            "0313510827",
            "Vietcombank - 0071001288999",
            "Đối tác phân phối cấp 1 iPhone, Apple Watch chính hãng VN/A",
            "Đang hợp tác",
            "2026-01-10T08:00:00.000Z",
        ),
        (
            "sup-samsung-vina",
            "NCC-002",
            "Công ty Điện tử Samsung Vina",
            "Trần Thu Hà",
            "0908889999",
            "enterprise@samsungvina.vn",
            "Bitexco Financial Tower, 2 Hải Triều, Quận 1, TP.HCM",
            "0300741957",
            "BIDV - 12010000998877",
            "Cung ứng trực tiếp Galaxy S26 Series, Z Fold7/Flip7 & hệ sinh thái Galaxy",
            "Đang hợp tác",
            "2026-01-12T09:15:00.000Z",
        ),
        (
            "sup-digiworld",
            "NCC-003",
            "Công ty CP Thế Giới Số (Digiworld)",
            "Lê Hoàng Bách",
            "0913456789",
            "wholesale@dgw.com.vn",
            "195-197 Nguyễn Thái Bình, Quận 1, TP.HCM",
            "0302888999",
            "VietinBank - 113002889966",
            "Nhà phân phối độc quyền Xiaomi Flagship Leica & thiết bị đeo thông minh",
            "Đang hợp tác",
            "2026-02-05T10:00:00.000Z",
        ),
        (
            "sup-synnex-fpt",
            "NCC-004",
            "Công ty TNHH Phân phối Synnex FPT",
            "Phạm Quốc Khánh",
            "0988776655",
            "channel@synnexfpt.com",
            "Tòa nhà FPT Cầu Giấy, 17 Duy Tân, Cầu Giấy, Hà Nội",
            "0104892315",
            "TPBank - 000088899968",
            "Nguồn cung đa thương hiệu Apple, OPPO Find Series tại khu vực phía Bắc",
            "Đang hợp tác",
            "2026-02-18T08:30:00.000Z",
        ),
        (
            "sup-petrosetco",
            "NCC-005",
            "Công ty CP Dịch vụ Phân phối Tổng hợp Dầu khí (PSD)",
            "Đặng Thanh Tùng",
            "0938112233",
            "kd@psd.com.vn",
            "24-26 Hồ Tùng Mậu, Quận 1, TP.HCM",
            "0305482862",
            "MBBank - 889966889966",
            "Phân phối Samsung & phụ kiện năng lượng chính hãng toàn quốc",
            "Đang hợp tác",
            "2026-03-11T14:20:00.000Z",
        ),
        (
            "sup-audio-anker",
            "NCC-006",
            "Công ty TNHH Âm thanh & Phụ kiện Tinh Hoa Việt",
            "Vũ Ngọc Mai",
            "0976543210",
            "partner@tinhhoaaudio.vn",
            "89 Thái Hà, Đống Đa, Hà Nội",
            "0108765432",
            "Techcombank - 190368689999",
            "Nhập khẩu chính ngạch B&O, trạm sạc GaN Pro & tai nghe Hi-Res ANC",
            "Đang hợp tác",
            "2026-04-02T09:45:00.000Z",
        ),
        (
            "sup-achau-old",
            "NCC-007",
            "Công ty TNHH Thương mại Viễn thông Á Châu",
            "Hoàng Văn Hải",
            "0944556677",
            "info@achautelecom.vn",
            "112 Điện Biên Phủ, Quận Thanh Khê, Đà Nẵng",
            "0401234987",
            "ACB - 168168999",
            "Tạm dừng nhập hàng do chuyển đổi cơ cấu danh mục sang dòng cao cấp",
            "Ngừng hợp tác",
            "2026-05-20T11:00:00.000Z",
        ),
    ]
    cur.executemany(
        """INSERT INTO nha_cung_cap (
            ma, ma_ncc, ten_ncc, nguoi_lien_he, so_dien_thoai, email, dia_chi,
            ma_so_thue, tai_khoan_nh, ghi_chu, trang_thai, ngay_tao
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        suppliers,
    )

    # =========================================================================
    # 3. PRODUCTS (16 Rich Products across all 5 price tiers & 4 categories)
    # =========================================================================
    products = [
        # --- > 35M ---
        {
            "id": "prod-ip17pm-1tb",
            "slug": "iphone-17-pro-max-1tb-vna",
            "name": "iPhone 17 Pro Max 1TB Chính Hãng VN/A",
            "brand": "Apple",
            "category": "iphone",
            "price": 43990000,
            "original_price": 45990000,
            "cost_price": 38500000,
            "stock_quantity": 14,
            "supplier_id": "sup-apple-vn",
            "status_note": "Bản Đặc Quyền 1TB",
            "image": "/assets/images/product_iphone_titanium_1794800168385.jpg",
            "gallery": [
                "/assets/images/product_iphone_titanium_1794800168385.jpg",
                "/assets/images/prod_iphone_pro.jpg",
                "/assets/images/hero_flagship_showcase_1794800168024.jpg",
            ],
            "storages": ["512GB", "1TB"],
            "colors": [
                {"name": "Titan Sa Mạc", "hex": "#C2A88B"},
                {"name": "Titan Tự Nhiên", "hex": "#A5A29C"},
                {"name": "Titan Đen", "hex": "#232321"},
            ],
            "description": "Phiên bản bộ nhớ 1TB tối thượng dành cho nhà sáng tạo nội dung chuyên nghiệp quay Apple ProRes Log 4K 120fps. Khung viền Titanium cấp hàng không vũ trụ và chip A19 Pro 2nm.",
            "specs": [
                {"label": "Màn hình", "value": "6.9\" Super Retina XDR ProMotion 120Hz"},
                {"label": "Vi xử lý", "value": "Apple A19 Pro 2nm (6 nhân GPU)"},
                {"label": "Camera", "value": "3 Camera 48MP Fusion + Tele 5x Tetraprism"},
                {"label": "Pin & Sạc", "value": "4.850 mAh · MagSafe 25W & USB-C PD 45W"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-09-20T08:00:00.000Z",
        },
        {
            "id": "prod-zfold7-512",
            "slug": "samsung-galaxy-z-fold-7-512gb",
            "name": "Samsung Galaxy Z Fold 7 512GB 5G",
            "brand": "Samsung",
            "category": "samsung",
            "price": 44990000,
            "original_price": 47990000,
            "cost_price": 39200000,
            "stock_quantity": 8,
            "supplier_id": "sup-samsung-vina",
            "status_note": "Tuyệt tác gập mỏng 4.2mm",
            "image": "/assets/images/product_galaxy_fold_1794800168759.jpg",
            "gallery": [
                "/assets/images/product_galaxy_fold_1794800168759.jpg",
                "/assets/images/prod_galaxy_ultra.jpg",
            ],
            "storages": ["256GB", "512GB", "1TB"],
            "colors": [
                {"name": "Bạc Shadow Titanium", "hex": "#B5B7BA"},
                {"name": "Xanh Navy Crafted", "hex": "#1E293B"},
            ],
            "description": "Thiết kế bản lề FlexHinge thế hệ mới siêu mỏng chỉ 4.2mm khi mở, màn hình chính 8.0 inch Dynamic AMOLED 2X không nếp gấp kết hợp trọn bộ Galaxy AI tiếng Việt cho doanh nhân.",
            "specs": [
                {"label": "Màn hình", "value": "Chính 8.0\" + Phụ 6.5\" Dynamic AMOLED 2X"},
                {"label": "Vi xử lý", "value": "Snapdragon 8 Elite for Galaxy"},
                {"label": "Kháng nước", "value": "IP48 · Khung Armor Titanium"},
                {"label": "Đặc quyền", "value": "Samsung Care+ 12 tháng toàn cầu"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-09-22T09:00:00.000Z",
        },
        {
            "id": "prod-iphone-17-pro-max",
            "slug": "iphone-17-pro-max-256gb",
            "name": "iPhone 17 Pro Max 256GB Chính Hãng VN/A",
            "brand": "Apple",
            "category": "iphone",
            "price": 35490000,
            "original_price": 36990000,
            "cost_price": 31200000,
            "stock_quantity": 22,
            "supplier_id": "sup-apple-vn",
            "status_note": "Bán chạy #1",
            "image": "/assets/images/prod_iphone_pro.jpg",
            "gallery": [
                "/assets/images/prod_iphone_pro.jpg",
                "/assets/images/product_iphone_titanium_1794800168385.jpg",
            ],
            "storages": ["256GB", "512GB"],
            "colors": [
                {"name": "Titan Sa Mạc", "hex": "#C2A88B"},
                {"name": "Titan Trắng", "hex": "#EAE8E3"},
                {"name": "Titan Đen", "hex": "#232321"},
            ],
            "description": "Mẫu flagship được săn đón nhất năm 2026 tại VPhone với thời lượng pin 33 giờ xem video liên tục, nút Camera Control cảm ứng lực thông minh và kính Ceramic Shield thế hệ 2.",
            "specs": [
                {"label": "Màn hình", "value": "6.9\" Super Retina XDR 2.000 nits"},
                {"label": "Vi xử lý", "value": "Apple A19 Pro Neural Engine 38 TOPS"},
                {"label": "Camera", "value": "48MP Main + 48MP Ultra Wide + 48MP Tele 5x"},
                {"label": "Bảo hành", "value": "12 tháng Apple VN + VIP 1 đổi 1"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-09-25T10:00:00.000Z",
        },
        # --- 25M - 35M ---
        {
            "id": "prod-galaxy-s26-ultra",
            "slug": "samsung-galaxy-s26-ultra-512gb",
            "name": "Samsung Galaxy S26 Ultra 512GB SSVN",
            "brand": "Samsung",
            "category": "samsung",
            "price": 33490000,
            "original_price": 35990000,
            "cost_price": 28800000,
            "stock_quantity": 16,
            "supplier_id": "sup-samsung-vina",
            "status_note": "S-Pen & Galaxy AI",
            "image": "/assets/images/product_galaxy_ultra_1794800168724.jpg",
            "gallery": [
                "/assets/images/product_galaxy_ultra_1794800168724.jpg",
                "/assets/images/prod_galaxy_ultra.jpg",
            ],
            "storages": ["256GB", "512GB", "1TB"],
            "colors": [
                {"name": "Xám Titan", "hex": "#7D7A74"},
                {"name": "Đen Obsidian", "hex": "#1D1D1B"},
                {"name": "Xanh Ngọc Bích", "hex": "#4F6D66"},
            ],
            "description": "Đỉnh cao Android với màn hình Gorilla Armor 2 triệt tiêu 99% phản xạ ánh sáng, bút S-Pen tích hợp và cụm camera 200MP tiềm vọng kép thu sáng ban đêm xuất sắc.",
            "specs": [
                {"label": "Màn hình", "value": "6.9\" QHD+ Dynamic AMOLED 2X 2.600 nits"},
                {"label": "Camera", "value": "200MP Wide + 50MP Periscope 5x + 50MP UW"},
                {"label": "Vi xử lý", "value": "Snapdragon 8 Elite for Galaxy (3nm)"},
                {"label": "Pin & Sạc", "value": "5.000 mAh · Sạc siêu nhanh 45W"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-01T08:00:00.000Z",
        },
        {
            "id": "prod-xiaomi-15-ultra",
            "slug": "xiaomi-15-ultra-5g-leica-512gb",
            "name": "Xiaomi 15 Ultra 5G Leica Summilux 512GB",
            "brand": "Xiaomi",
            "category": "android",
            "price": 31990000,
            "original_price": 34990000,
            "cost_price": 27100000,
            "stock_quantity": 11,
            "supplier_id": "sup-digiworld",
            "status_note": "Tặng kèm Photography Kit",
            "image": "/assets/images/product_android_leica_1794800169600.jpg",
            "gallery": [
                "/assets/images/product_android_leica_1794800169600.jpg",
                "/assets/images/prod_ceramic_phone.jpg",
            ],
            "storages": ["512GB", "1TB"],
            "colors": [
                {"name": "Đen Da Thuộc Leica", "hex": "#222220"},
                {"name": "Trắng Gốm Ceramic", "hex": "#F1EFEA"},
            ],
            "description": "Ống kính Leica Summilux cảm biến 1-inch kết hợp tele tiềm vọng 200MP tiêu cự 100mm cho chất ảnh chân dung và đường phố giàu cảm xúc như máy ảnh Rangefinder thực thụ.",
            "specs": [
                {"label": "Hệ thống ống kính", "value": "Leica Quad 50MP 1-inch + 200MP Periscope"},
                {"label": "Vi xử lý", "value": "Snapdragon 8 Elite · RAM 16GB LPDDR5X"},
                {"label": "Pin", "value": "Silicon-Carbon 6.000 mAh · HyperCharge 90W"},
                {"label": "Bảo hành", "value": "24 tháng chính hãng Digiworld VIP"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-04T09:30:00.000Z",
        },
        {
            "id": "prod-iphone-17-pro",
            "slug": "iphone-17-pro-256gb-vna",
            "name": "iPhone 17 Pro 256GB Chính Hãng VN/A",
            "brand": "Apple",
            "category": "iphone",
            "price": 29990000,
            "original_price": 31490000,
            "cost_price": 26200000,
            "stock_quantity": 19,
            "supplier_id": "sup-synnex-fpt",
            "status_note": "Kích thước 6.3\" gọn gàng",
            "image": "/assets/images/product_iphone_titanium_1794800168385.jpg",
            "gallery": ["/assets/images/product_iphone_titanium_1794800168385.jpg"],
            "storages": ["128GB", "256GB", "512GB"],
            "colors": [
                {"name": "Titan Tự Nhiên", "hex": "#A5A29C"},
                {"name": "Titan Sa Mạc", "hex": "#C2A88B"},
            ],
            "description": "Sức mạnh trọn vẹn của dòng Pro với ống kính tiềm vọng 5x trong thân máy 6.3 inch viền siêu mỏng, cầm nắm hoàn hảo bằng một tay.",
            "specs": [
                {"label": "Màn hình", "value": "6.3\" Super Retina XDR 120Hz"},
                {"label": "Chip", "value": "Apple A19 Pro"},
                {"label": "Khung vỏ", "value": "Titanium Cấp 5"},
                {"label": "Bảo hành", "value": "12 tháng chính hãng VN/A"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-06T11:00:00.000Z",
        },
        {
            "id": "prod-oppo-find-x8-pro",
            "slug": "oppo-find-x8-pro-5g-512gb",
            "name": "OPPO Find X8 Pro 5G Hasselblad 512GB",
            "brand": "OPPO",
            "category": "android",
            "price": 27990000,
            "original_price": 29990000,
            "cost_price": 23900000,
            "stock_quantity": 7,
            "supplier_id": "sup-synnex-fpt",
            "status_note": "Kép Tiềm Vọng Hasselblad",
            "image": "/assets/images/prod_ceramic_phone.jpg",
            "gallery": ["/assets/images/prod_ceramic_phone.jpg"],
            "storages": ["512GB"],
            "colors": [
                {"name": "Trắng Ngọc Trai", "hex": "#F4F1EA"},
                {"name": "Đen Vũ Trụ", "hex": "#202124"},
            ],
            "description": "Smartphone đầu tiên trang bị hệ thống tiềm vọng kép 3x & 6x tinh chỉnh màu sắc chân dung bởi Hasselblad cùng viên pin Silicon-Carbon siêu mỏng.",
            "specs": [
                {"label": "Camera", "value": "4 Camera 50MP Hasselblad Dual-Periscope"},
                {"label": "Vi xử lý", "value": "MediaTek Dimensity 9400 (3nm)"},
                {"label": "Pin", "value": "5.910 mAh · SuperVOOC 80W"},
                {"label": "Kháng nước", "value": "IP68 / IP69"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-10T10:15:00.000Z",
        },
        # --- 15M - 25M ---
        {
            "id": "prod-iphone-17-std",
            "slug": "iphone-17-128gb-chinh-hang-vna",
            "name": "iPhone 17 128GB Chính Hãng VN/A",
            "brand": "Apple",
            "category": "iphone",
            "price": 22990000,
            "original_price": 23990000,
            "cost_price": 19600000,
            "stock_quantity": 15,
            "supplier_id": "sup-apple-vn",
            "status_note": "Màn hình 120Hz mới",
            "image": "/assets/images/hero_flagship_lineup.jpg",
            "gallery": ["/assets/images/hero_flagship_lineup.jpg"],
            "storages": ["128GB", "256GB"],
            "colors": [
                {"name": "Xanh Lưu Ly", "hex": "#4E6E9E"},
                {"name": "Hồng Phấn", "hex": "#E6C6CE"},
                {"name": "Đen Nhám", "hex": "#262626"},
            ],
            "description": "Nâng cấp vượt bậc với màn hình ProMotion 120Hz lần đầu xuất hiện trên dòng tiêu chuẩn, nút Action Button đa năng và chip A19 mạnh mẽ.",
            "specs": [
                {"label": "Màn hình", "value": "6.1\" Super Retina XDR 120Hz"},
                {"label": "Chip", "value": "Apple A19"},
                {"label": "Camera", "value": "48MP Fusion + 12MP Ultra Wide Macro"},
                {"label": "Trọng lượng", "value": "Siêu nhẹ 170g"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-12T08:45:00.000Z",
        },
        {
            "id": "prod-zflip7-256",
            "slug": "samsung-galaxy-z-flip-7-256gb",
            "name": "Samsung Galaxy Z Flip 7 5G 256GB",
            "brand": "Samsung",
            "category": "samsung",
            "price": 23490000,
            "original_price": 25990000,
            "cost_price": 19800000,
            "stock_quantity": 9,
            "supplier_id": "sup-petrosetco",
            "status_note": "Biểu tượng thời trang",
            "image": "/assets/images/prod_galaxy_ultra.jpg",
            "gallery": ["/assets/images/prod_galaxy_ultra.jpg"],
            "storages": ["256GB", "512GB"],
            "colors": [
                {"name": "Xanh Mint", "hex": "#B7E0D2"},
                {"name": "Vàng Champagne", "hex": "#E7D7B8"},
            ],
            "description": "Màn hình ngoài FlexWindow tràn viền 4.0 inch, camera chính 50MP tự động căn khung FlexCam thông minh và thời lượng pin đủ trọn ngày dài.",
            "specs": [
                {"label": "Màn hình", "value": "Chính 6.7\" 120Hz + Phụ 4.0\" AMOLED"},
                {"label": "Camera", "value": "50MP OIS + 12MP Ultra Wide"},
                {"label": "Pin", "value": "4.300 mAh"},
                {"label": "Kháng nước", "value": "IP48"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-15T13:20:00.000Z",
        },
        {
            "id": "prod-xiaomi-15-std",
            "slug": "xiaomi-15-5g-ceramic-256gb",
            "name": "Xiaomi 15 5G Ống Kính Leica 256GB",
            "brand": "Xiaomi",
            "category": "android",
            "price": 19990000,
            "original_price": 21990000,
            "cost_price": 16800000,
            "stock_quantity": 3,
            "supplier_id": "sup-digiworld",
            "status_note": "Sắp cháy hàng",
            "image": "/assets/images/product_android_leica_1794800169600.jpg",
            "gallery": ["/assets/images/product_android_leica_1794800169600.jpg"],
            "storages": ["256GB", "512GB"],
            "colors": [
                {"name": "Trắng Lụa", "hex": "#F3F2EE"},
                {"name": "Xanh Rêu Đá", "hex": "#5C6F68"},
            ],
            "description": "Flagship nhỏ gọn 6.36 inch viền đối xứng 1.38mm mỏng nhất thế giới, cảm biến vân tay siêu âm và 3 camera Leica 50MP đồng tiêu cự.",
            "specs": [
                {"label": "Màn hình", "value": "6.36\" LTPO OLED 3.200 nits"},
                {"label": "Chip", "value": "Snapdragon 8 Elite"},
                {"label": "Pin", "value": "5.400 mAh · Sạc nhanh 90W"},
                {"label": "Bảo hành", "value": "24 tháng chính hãng"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-18T15:00:00.000Z",
        },
        # --- 5M - 15M ---
        {
            "id": "prod-apple-watch-ultra3",
            "slug": "apple-watch-ultra-3-49mm-titanium",
            "name": "Apple Watch Ultra 3 GPS + Cellular 49mm Titan",
            "brand": "Apple",
            "category": "accessories",
            "price": 14490000,
            "original_price": 15990000,
            "cost_price": 12100000,
            "stock_quantity": 12,
            "supplier_id": "sup-apple-vn",
            "status_note": "Vỏ Titan Tự Nhiên / Đen",
            "image": "/assets/images/prod_tech_accessories.jpg",
            "gallery": ["/assets/images/prod_tech_accessories.jpg"],
            "storages": ["49mm Milanese Loop", "49mm Alpine Loop"],
            "colors": [
                {"name": "Titan Đen Satin", "hex": "#222222"},
                {"name": "Titan Tự Nhiên", "hex": "#ABA7A0"},
            ],
            "description": "Đồng hồ thể thao chuyên nghiệp mặt kính Sapphire phẳng, định vị GPS băng tần kép chuẩn xác tuyệt đối và pin lên đến 72 giờ ở chế độ tiết kiệm.",
            "specs": [
                {"label": "Vật liệu", "value": "Titanium chuẩn hàng không + Kính Sapphire"},
                {"label": "Độ sáng", "value": "3.000 nits LTPO3 OLED"},
                {"label": "Chống nước", "value": "100m · Chuẩn lặn EN13319"},
                {"label": "Kết nối", "value": "eSIM độc lập tại Việt Nam"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-20T09:00:00.000Z",
        },
        {
            "id": "prod-beoplay-ex",
            "slug": "tai-nghe-bang-olufsen-beoplay-ex",
            "name": "Tai Nghe Bang & Olufsen Beoplay EX Flagship ANC",
            "brand": "Bang & Olufsen",
            "category": "accessories",
            "price": 8990000,
            "original_price": 10490000,
            "cost_price": 7100000,
            "stock_quantity": 6,
            "supplier_id": "sup-audio-anker",
            "status_note": "Âm thanh Bắc Âu",
            "image": "/assets/images/product_anc_earbuds_1794800170549.jpg",
            "gallery": ["/assets/images/product_anc_earbuds_1794800170549.jpg"],
            "storages": ["Bản Quốc Tế Chính Ngạch"],
            "colors": [
                {"name": "Black Anthracite", "hex": "#1E1F21"},
                {"name": "Gold Tone", "hex": "#C8B28A"},
            ],
            "description": "Mặt kính cường lực viền nhôm phay xước chế tác tại Đan Mạch, driver Neodymium 9.2mm mang lại chất âm chi tiết, ấm áp vượt chuẩn tai nghe True Wireless.",
            "specs": [
                {"label": "Driver", "value": "9.2mm Neodymium · aptX Adaptive"},
                {"label": "Kháng nước", "value": "IP57 chống bụi và nước hoàn toàn"},
                {"label": "Sạc", "value": "USB-C & Sạc không dây chuẩn Qi"},
                {"label": "Bảo hành", "value": "24 tháng chính hãng"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-10-24T11:30:00.000Z",
        },
        {
            "id": "prod-galaxy-ring",
            "slug": "nhan-thong-minh-samsung-galaxy-ring-titanium",
            "name": "Nhẫn Thông Minh Samsung Galaxy Ring Titanium",
            "brand": "Samsung",
            "category": "accessories",
            "price": 9490000,
            "original_price": 9990000,
            "cost_price": 7800000,
            "stock_quantity": 0,
            "supplier_id": "sup-samsung-vina",
            "status_note": "Đang chờ lô mới",
            "image": "/assets/images/editorial_flagship_journal_1794800171293.jpg",
            "gallery": ["/assets/images/editorial_flagship_journal_1794800171293.jpg"],
            "storages": ["Size 8", "Size 9", "Size 10"],
            "colors": [
                {"name": "Titanium Gold", "hex": "#D4AF37"},
                {"name": "Titanium Black", "hex": "#222222"},
            ],
            "description": "Theo dõi giấc ngủ, nhịp tim và điểm năng lượng Energy Score 24/7 siêu nhẹ chỉ 2.3g với thời lượng pin 7 ngày liên tục.",
            "specs": [
                {"label": "Chất liệu", "value": "Titanium Grade 5 siêu nhẹ 2.3g"},
                {"label": "Thời lượng pin", "value": "Lên tới 7 ngày + Hộp sạc LED"},
                {"label": "Kháng nước", "value": "10ATM + IP68"},
            ],
            "in_stock": 0,
            "is_visible": 1,
            "created_at": "2026-10-28T10:00:00.000Z",
        },
        # --- < 5M ---
        {
            "id": "prod-anc-earbuds-flagship",
            "slug": "tai-nghe-khong-day-vphone-anc-pro-ldac",
            "name": "Tai Nghe Không Dây VPhone Studio ANC Pro LDAC",
            "brand": "VPhone Audio",
            "category": "accessories",
            "price": 4490000,
            "original_price": 5290000,
            "cost_price": 3100000,
            "stock_quantity": 28,
            "supplier_id": "sup-audio-anker",
            "status_note": "Best-seller Phụ kiện",
            "image": "/assets/images/product_anc_earbuds_1794800170549.jpg",
            "gallery": ["/assets/images/product_anc_earbuds_1794800170549.jpg"],
            "storages": ["Tiêu chuẩn"],
            "colors": [
                {"name": "Obsidian Matte", "hex": "#1F1F1D"},
                {"name": "Bạc Xước", "hex": "#A4A29D"},
            ],
            "description": "Chống ồn chủ động thích ứng 52dB, driver đồng trục kép hỗ trợ LDAC Lossless 24-bit/96kHz trong hộp sạc kim loại phay xước sang trọng.",
            "specs": [
                {"label": "Chống ồn", "value": "Hybrid ANC 52dB thích ứng"},
                {"label": "Âm thanh", "value": "Hi-Res Wireless LDAC / AAC"},
                {"label": "Thời lượng pin", "value": "38 giờ cùng hộp sạc"},
                {"label": "Kháng bụi nước", "value": "IP55"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-11-01T08:00:00.000Z",
        },
        {
            "id": "prod-gan-station-140w",
            "slug": "tram-sac-nhanh-gan-140w-qi2-magsafe-3in1",
            "name": "Trạm Sạc Để Bàn GaN 140W & Đế Từ Tính Qi2 3-in-1",
            "brand": "Anker Prime",
            "category": "accessories",
            "price": 2490000,
            "original_price": 2890000,
            "cost_price": 1650000,
            "stock_quantity": 35,
            "supplier_id": "sup-audio-anker",
            "status_note": "Chuẩn Qi2 15W chính thức",
            "image": "/assets/images/prod_tech_accessories.jpg",
            "gallery": ["/assets/images/prod_tech_accessories.jpg"],
            "storages": ["140W Desktop"],
            "colors": [{"name": "Xám Không Gian", "hex": "#3F3F46"}],
            "description": "Giải pháp gọn bàn làm việc cho chủ nhân hệ sinh thái flagship: sạc đồng thời MacBook, iPhone chuẩn Qi2 15W, Apple Watch và tai nghe không dây.",
            "specs": [
                {"label": "Tổng công suất", "value": "140W PD 3.1 + Màn hình kiểm soát nhiệt"},
                {"label": "Cổng kết nối", "value": "3 USB-C + Đế từ tính Qi2"},
                {"label": "Bảo hành", "value": "24 tháng 1 đổi 1"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-11-03T09:00:00.000Z",
        },
        {
            "id": "prod-gan-65w-magsafe",
            "slug": "bo-sac-nhanh-magsafe-gan-65w-kevlar",
            "name": "Bộ Sạc Nhanh MagSafe / GaN 65W Cáp Dù Kevlar",
            "brand": "Anker Prime",
            "category": "accessories",
            "price": 1290000,
            "original_price": 1590000,
            "cost_price": 820000,
            "stock_quantity": 42,
            "supplier_id": "sup-audio-anker",
            "status_note": "Phụ kiện thiết yếu",
            "image": "/assets/images/product_gan_charger_1794800169757.jpg",
            "gallery": ["/assets/images/product_gan_charger_1794800169757.jpg"],
            "storages": ["Combo 65W + Cáp 1.8m"],
            "colors": [
                {"name": "Đen Nhám", "hex": "#1A1A18"},
                {"name": "Trắng Kem", "hex": "#ECEAE4"},
            ],
            "description": "Combo củ sạc GaN Pro 65W hai cổng USB-C chuẩn PD 3.1 kèm cáp dù Kevlar chịu uốn gập 30.000 lần, kiểm soát nhiệt độ chủ động bảo vệ tuổi thọ pin.",
            "specs": [
                {"label": "Công suất", "value": "65W USB-C PD PPS"},
                {"label": "Công nghệ", "value": "ActiveShield 3.0 đo nhiệt 3 triệu lần/ngày"},
                {"label": "Bảo hành", "value": "24 tháng 1 đổi 1"},
            ],
            "in_stock": 1,
            "is_visible": 1,
            "created_at": "2026-11-04T10:00:00.000Z",
        },
    ]

    for p in products:
        html_desc = f"<p>{p['description']}</p>"
        cur.execute(
            """INSERT INTO san_pham (
                ma, duong_dan, ten_san_pham, thuong_hieu, danh_muc, gia_ban, gia_goc, nhan_trang_thai,
                anh_dai_dien, thu_vien_anh_json, dung_luong_json, mau_sac_json, mo_ta,
                mo_ta_html, thong_so_json, con_hang, hien_thi, ngay_tao,
                so_luong_ton, gia_von, ma_nha_cung_cap
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                p["id"],
                p["slug"],
                p["name"],
                p["brand"],
                p["category"],
                p["price"],
                p["original_price"],
                p["status_note"],
                p["image"],
                json.dumps(p["gallery"], ensure_ascii=False),
                json.dumps(p["storages"], ensure_ascii=False),
                json.dumps(p["colors"], ensure_ascii=False),
                p["description"],
                html_desc,
                json.dumps(p["specs"], ensure_ascii=False),
                p["in_stock"],
                p["is_visible"],
                p["created_at"],
                p["stock_quantity"],
                p["cost_price"],
                p["supplier_id"],
            ),
        )

    prod_by_id = {p["id"]: p for p in products}

    # =========================================================================
    # 4. IMPORT RECEIPTS (10 Realistic Warehouse Receipts)
    # =========================================================================
    def make_imp_item(pid, qty):
        pr = prod_by_id[pid]
        return {
            "productId": pid,
            "productName": pr["name"],
            "brand": pr["brand"],
            "category": pr["category"],
            "image": pr["image"],
            "quantity": qty,
            "importPrice": pr["cost_price"],
            "suggestedSellPrice": pr["price"],
            "updateSellPrice": False,
            "isNewProduct": False,
            "lineTotal": pr["cost_price"] * qty,
        }

    raw_imports = [
        (
            "imp-1001",
            "PN-1001",
            "sup-apple-vn",
            "Công ty TNHH Apple Việt Nam",
            [make_imp_item("prod-iphone-17-pro-max", 15), make_imp_item("prod-ip17pm-1tb", 8)],
            "Đã thanh toán",
            1.0,
            "Hoàn tất",
            "VPhone Flagship — Quận 1, TP.HCM",
            "Lô mở bán đợt 1 iPhone 17 Pro Max VN/A nguyên seal Apple",
            "2026-09-26T09:00:00.000Z",
        ),
        (
            "imp-1002",
            "PN-1002",
            "sup-samsung-vina",
            "Công ty Điện tử Samsung Vina",
            [make_imp_item("prod-galaxy-s26-ultra", 12), make_imp_item("prod-zfold7-512", 6)],
            "Đã thanh toán",
            1.0,
            "Hoàn tất",
            "Kho Tổng VPhone",
            "Hóa đơn GTGT #0089412 - Hàng chính hãng SSVN đủ tem seal",
            "2026-10-03T10:30:00.000Z",
        ),
        (
            "imp-1003",
            "PN-1003",
            "sup-digiworld",
            "Công ty CP Thế Giới Số (Digiworld)",
            [make_imp_item("prod-xiaomi-15-ultra", 10), make_imp_item("prod-xiaomi-15-std", 8)],
            "Đã thanh toán",
            1.0,
            "Hoàn tất",
            "VPhone Boutique — Hoàn Kiếm, Hà Nội",
            "Kèm quà tặng bộ Photography Kit chính hãng Leica",
            "2026-10-14T14:00:00.000Z",
        ),
        (
            "imp-1004",
            "PN-1004",
            "sup-audio-anker",
            "Công ty TNHH Âm thanh & Phụ kiện Tinh Hoa Việt",
            [
                make_imp_item("prod-gan-65w-magsafe", 40),
                make_imp_item("prod-gan-station-140w", 25),
                make_imp_item("prod-anc-earbuds-flagship", 20),
            ],
            "Đã thanh toán",
            1.0,
            "Hoàn tất",
            "Kho Tổng VPhone",
            "Bổ sung phụ kiện sạc GaN & tai nghe phục vụ mùa mua sắm cuối năm",
            "2026-11-05T08:45:00.000Z",
        ),
        (
            "imp-1005",
            "PN-1005",
            "sup-synnex-fpt",
            "Công ty TNHH Phân phối Synnex FPT",
            [make_imp_item("prod-iphone-17-pro", 12), make_imp_item("prod-oppo-find-x8-pro", 8)],
            "Công nợ một phần",
            0.7,
            "Hoàn tất",
            "VPhone Boutique — Hoàn Kiếm, Hà Nội",
            "Thanh toán trước 70%, công nợ 30 ngày theo hợp đồng đại lý FPT",
            "2026-11-16T11:20:00.000Z",
        ),
        (
            "imp-1006",
            "PN-1006",
            "sup-petrosetco",
            "Công ty CP Dịch vụ Phân phối Tổng hợp Dầu khí (PSD)",
            [make_imp_item("prod-zflip7-256", 10)],
            "Đã thanh toán",
            1.0,
            "Hoàn tất",
            "VPhone Flagship — Quận 1, TP.HCM",
            "Nhập bổ sung dòng Z Flip7 màu Xanh Mint & Champagne",
            "2026-11-22T15:10:00.000Z",
        ),
        (
            "imp-1007",
            "PN-1007",
            "sup-apple-vn",
            "Công ty TNHH Apple Việt Nam",
            [
                make_imp_item("prod-iphone-17-std", 14),
                make_imp_item("prod-apple-watch-ultra3", 10),
            ],
            "Công nợ một phần",
            0.6,
            "Hoàn tất",
            "Kho Tổng VPhone",
            "Bổ sung tồn kho tháng 12 - Đối soát công nợ cuối quý IV",
            "2026-11-29T09:30:00.000Z",
        ),
        (
            "imp-1008",
            "PN-1008",
            "sup-audio-anker",
            "Công ty TNHH Âm thanh & Phụ kiện Tinh Hoa Việt",
            [make_imp_item("prod-beoplay-ex", 8)],
            "Đã thanh toán",
            1.0,
            "Hoàn tất",
            "VPhone Lounge — Hải Châu, Đà Nẵng",
            "Phân bổ dòng tai nghe B&O cao cấp cho showroom mới",
            "2026-12-03T10:15:00.000Z",
        ),
        (
            "imp-1009",
            "PN-1009",
            "sup-samsung-vina",
            "Công ty Điện tử Samsung Vina",
            [make_imp_item("prod-galaxy-ring", 10), make_imp_item("prod-galaxy-s26-ultra", 5)],
            "Chưa thanh toán",
            0.0,
            "Nháp",
            "Kho Tổng VPhone",
            "Phiếu nháp chờ kho kiểm đếm serial lô Galaxy Ring vừa cập cảng sáng 06/12",
            "2026-12-06T08:30:00.000Z",
        ),
        (
            "imp-1010",
            "PN-1010",
            "sup-achau-old",
            "Công ty TNHH Thương mại Viễn thông Á Châu",
            [make_imp_item("prod-gan-65w-magsafe", 15)],
            "Chưa thanh toán",
            0.0,
            "Đã hủy",
            "Kho Tổng VPhone",
            "Hủy phiếu do NCC giao chậm tiến độ cam kết",
            "2026-10-25T16:00:00.000Z",
        ),
    ]

    for (
        iid,
        rcode,
        sid,
        sname,
        items,
        pstatus,
        paid_ratio,
        status,
        wh,
        note,
        cat,
    ) in raw_imports:
        t_qty = sum(i["quantity"] for i in items)
        t_amt = sum(i["lineTotal"] for i in items)
        paid = int(round(t_amt * paid_ratio))
        cur.execute(
            """INSERT INTO phieu_nhap (
                ma, ma_phieu_nhap, ma_nha_cung_cap, ten_nha_cung_cap, danh_sach_sp_json,
                tong_so_luong, tong_tien, da_thanh_toan, trang_thai_tt,
                trang_thai, kho_nhap, ghi_chu, ngay_tao
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                iid,
                rcode,
                sid,
                sname,
                json.dumps(items, ensure_ascii=False),
                t_qty,
                t_amt,
                paid,
                pstatus,
                status,
                wh,
                note,
                cat,
            ),
        )

    # =========================================================================
    # 5. ORDERS (28 Orders spanning Mar 2026 -> Dec 06, 2026 for rich charts!)
    # =========================================================================
    def make_cart_item(pid, qty, storage_idx=0, color_idx=0):
        pr = prod_by_id[pid]
        st = pr["storages"][min(storage_idx, len(pr["storages"]) - 1)]
        col = pr["colors"][min(color_idx, len(pr["colors"]) - 1)]
        return {
            "key": f"{pid}__{st}__{col['name']}",
            "productId": pid,
            "name": pr["name"],
            "brand": pr["brand"],
            "image": pr["image"],
            "storage": st,
            "colorName": col["name"],
            "colorHex": col["hex"],
            "unitPrice": pr["price"],
            "quantity": qty,
        }

    raw_orders = [
        # Earlier months in 2026 (so "Năm nay" chart shows full multi-month trajectory!)
        ("VP-2601", "Nguyễn Hoàng Bách", "0903112233", "88 Nguyễn Huệ, Quận 1, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-iphone-17-pro", 1)], "2026-03-18T10:15:00.000Z", "Xuất hóa đơn công ty"),
        ("VP-2602", "Trần Bảo Ngọc", "0912889900", "14 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội", "Trả góp 0%", "PAID", "Hoàn tất", [make_cart_item("prod-galaxy-s26-ultra", 1)], "2026-04-22T14:30:00.000Z", ""),
        ("VP-2603", "Lê Minh Khang", "0989776655", "Khu đô thị Sala, TP. Thủ Đức, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-zfold7-512", 1), make_cart_item("prod-gan-65w-magsafe", 1)], "2026-05-15T09:40:00.000Z", "Giao hỏa tốc trước 12h"),
        ("VP-2604", "Phạm Thu Trang", "0977665544", "25 Bà Triệu, Hai Bà Trưng, Hà Nội", "COD", "PAID", "Hoàn tất", [make_cart_item("prod-iphone-17-std", 1), make_cart_item("prod-anc-earbuds-flagship", 1)], "2026-06-19T16:20:00.000Z", ""),
        ("VP-2605", "Đỗ Quang Huy", "0934556677", "Vinhomes Central Park, Bình Thạnh, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-ip17pm-1tb", 1)], "2026-07-24T11:05:00.000Z", "Khách VIP thân thiết"),
        ("VP-2606", "Vũ Mai Phương", "0918223344", "102 Nguyễn Văn Linh, Hải Châu, Đà Nẵng", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-xiaomi-15-ultra", 1)], "2026-08-14T15:50:00.000Z", "Đóng gói chống sốc kỹ"),
        # 90-day window (Sep & Oct 2026)
        ("VP-2607", "Hoàng Đức Anh", "0909334455", "Tòa Keangnam Landmark 72, Nam Từ Liêm, Hà Nội", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-iphone-17-pro-max", 1), make_cart_item("prod-apple-watch-ultra3", 1)], "2026-09-28T10:10:00.000Z", ""),
        ("VP-2608", "Ngô Thanh Vân", "0945667788", "Thảo Điền, TP. Thủ Đức, TP.HCM", "Trả góp 0%", "PAID", "Hoàn tất", [make_cart_item("prod-zfold7-512", 1)], "2026-10-08T13:45:00.000Z", "Trả góp thẻ tín dụng Vietcombank"),
        ("VP-2609", "Bùi Tiến Dũng", "0966889911", "72 Lê Thánh Tôn, Quận 1, TP.HCM", "COD", "PAID", "Hoàn tất", [make_cart_item("prod-oppo-find-x8-pro", 1), make_cart_item("prod-gan-station-140w", 1)], "2026-10-19T17:15:00.000Z", ""),
        ("VP-2610", "Đinh Hương Giang", "0923445566", "KĐT Ciputra, Tây Hồ, Hà Nội", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-zflip7-256", 1), make_cart_item("prod-beoplay-ex", 1)], "2026-10-29T09:30:00.000Z", "Gói quà tặng sinh nhật"),
        # 30-day window (Nov 08 -> Nov 29, 2026)
        ("VP-2611", "Trương Gia Huy", "0905123890", "Phú Mỹ Hưng, Quận 7, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-iphone-17-pro-max", 1), make_cart_item("prod-gan-65w-magsafe", 2)], "2026-11-09T10:20:00.000Z", ""),
        ("VP-2612", "Lý Nhã Kỳ", "0919887766", "54 Đồng Khởi, Quận 1, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-ip17pm-1tb", 1), make_cart_item("prod-beoplay-ex", 1)], "2026-11-12T14:00:00.000Z", "Giao tận phòng VIP"),
        ("VP-2613", "Phan Mạnh Quỳnh", "0982345671", "Royal City, 72A Nguyễn Trãi, Thanh Xuân, Hà Nội", "COD", "PAID", "Hoàn tất", [make_cart_item("prod-xiaomi-15-std", 1)], "2026-11-15T16:40:00.000Z", ""),
        ("VP-2614", "Đặng Thu Thảo", "0939112299", "19 Tràng Thi, Hoàn Kiếm, Hà Nội", "Trả góp 0%", "PAID", "Hoàn tất", [make_cart_item("prod-galaxy-s26-ultra", 1)], "2026-11-18T11:10:00.000Z", ""),
        ("VP-2615", "Lương Xuân Trường", "0971223388", "Times City, Hai Bà Trưng, Hà Nội", "COD", "UNPAID", "Đã hủy", [make_cart_item("prod-iphone-17-std", 1)], "2026-11-21T19:00:00.000Z", "Khách đổi ý nâng cấp lên bản Pro Max"),
        ("VP-2616", "Lương Xuân Trường", "0971223388", "Times City, Hai Bà Trưng, Hà Nội", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-iphone-17-pro-max", 1), make_cart_item("prod-gan-station-140w", 1)], "2026-11-22T09:15:00.000Z", "Đơn đổi nâng cấp từ VP-2615"),
        ("VP-2617", "Châu Bùi", "0908665533", "92 Nam Kỳ Khởi Nghĩa, Quận 1, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-zflip7-256", 1), make_cart_item("prod-anc-earbuds-flagship", 1)], "2026-11-25T15:30:00.000Z", ""),
        ("VP-2618", "Đỗ Văn Thái", "0923849223", "18 Hoàng Quốc Việt, Cầu Giấy, Hà Nội", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-xiaomi-15-ultra", 1), make_cart_item("prod-gan-65w-magsafe", 1)], "2026-11-28T10:05:00.000Z", "Nguyên seal chưa kích hoạt"),
        # Last 7 days window (Nov 30 -> Dec 06, 2026 — EVERY DAY HAS DATA FOR 7-DAY CHART!)
        ("VP-2619", "Nguyễn Quang Hải", "0915667799", "KĐT EcoPark, Văn Giang, Hưng Yên", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-iphone-17-pro", 1)], "2026-11-30T11:20:00.000Z", ""),
        ("VP-2620", "Trịnh Thăng Bình", "0902445588", "210 Pasteur, Quận 3, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-galaxy-s26-ultra", 1), make_cart_item("prod-gan-station-140w", 1)], "2026-12-01T14:45:00.000Z", ""),
        ("VP-2621", "Hà Anh Tuấn", "0909998877", "36 Phùng Khắc Khoan, Quận 1, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-ip17pm-1tb", 1), make_cart_item("prod-beoplay-ex", 1)], "2026-12-02T10:30:00.000Z", "Giao kín đáo, giữ nguyên hộp vận chuyển"),
        ("VP-2622", "Mai Phương Thúy", "0988119922", "83 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội", "Trả góp 0%", "PAID", "Hoàn tất", [make_cart_item("prod-iphone-17-pro-max", 1)], "2026-12-03T16:10:00.000Z", ""),
        ("VP-2623", "Nguyễn Thúc Thùy Tiên", "0937882211", "Landmark 81, Bình Thạnh, TP.HCM", "Chuyển khoản", "PAID", "Hoàn tất", [make_cart_item("prod-oppo-find-x8-pro", 1), make_cart_item("prod-anc-earbuds-flagship", 2)], "2026-12-04T13:25:00.000Z", ""),
        ("VP-2624", "Đoàn Văn Hậu", "0962334477", "Vinhomes Smart City, Nam Từ Liêm, Hà Nội", "Chuyển khoản", "PAID", "Đang giao 2H", [make_cart_item("prod-iphone-17-pro-max", 1), make_cart_item("prod-apple-watch-ultra3", 1)], "2026-12-05T15:40:00.000Z", "Shipper kỹ thuật hỗ trợ chuyển dữ liệu iCloud"),
        ("VP-2625", "Hồ Ngọc Hà", "0903888999", "Khu biệt thự Thảo Điền, TP. Thủ Đức, TP.HCM", "Chuyển khoản", "PAID", "Đang giao 2H", [make_cart_item("prod-zfold7-512", 1)], "2026-12-05T18:05:00.000Z", ""),
        ("VP-2626", "Lê Hoàng Minh", "0914552266", "125 Cầu Giấy, Hà Nội", "COD", "UNPAID", "Đã xác nhận", [make_cart_item("prod-iphone-17-std", 1), make_cart_item("prod-gan-65w-magsafe", 1)], "2026-12-06T09:15:00.000Z", "Giao giờ hành chính sáng thứ Hai"),
        ("VP-2627", "Võ Hoàng Yến", "0907331155", "180 Hai Bà Trưng, Quận 1, TP.HCM", "Chuyển khoản", "UNPAID", "Chờ xác nhận", [make_cart_item("prod-xiaomi-15-ultra", 1), make_cart_item("prod-gan-station-140w", 1)], "2026-12-06T14:50:00.000Z", "Tư vấn thêm gói bảo hành rơi vỡ"),
        ("VP-2628", "Phạm Nhật Minh", "0983669988", "68 Nguyễn Chí Thanh, Đống Đa, Hà Nội", "Trả góp 0%", "UNPAID", "Chờ xác nhận", [make_cart_item("prod-galaxy-s26-ultra", 1)], "2026-12-06T18:30:00.000Z", "Khách cần gọi xác nhận hạn mức thẻ tín dụng"),
    ]

    for idx, (
        ocode,
        cname,
        cphone,
        caddr,
        pmethod,
        pstatus,
        status,
        items,
        cat,
        note,
    ) in enumerate(raw_orders, start=1):
        subtotal = sum(i["unitPrice"] * i["quantity"] for i in items)
        ship = 0
        total = subtotal + ship
        pref = f"FT26{100000 + idx}" if pstatus == "PAID" else None
        paid_at = cat if pstatus == "PAID" else None
        cur.execute(
            """INSERT INTO don_hang (
                ma, ma_don_hang, ten_khach_hang, so_dien_thoai, dia_chi,
                phuong_thuc_tt, phuong_thuc_gh, trang_thai_tt, ma_giao_dich, ngay_thanh_toan,
                ghi_chu, danh_sach_sp_json, tam_tinh, phi_van_chuyen, tong_tien, trang_thai, ngay_tao
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                f"ord-{idx:04d}",
                ocode,
                cname,
                cphone,
                caddr,
                pmethod,
                "Giao hỏa tốc 2H",
                pstatus,
                pref,
                paid_at,
                note,
                json.dumps(items, ensure_ascii=False),
                subtotal,
                ship,
                total,
                status,
                cat,
            ),
        )

    # =========================================================================
    # 6. APPOINTMENTS (9 Showroom Experience Bookings)
    # =========================================================================
    appointments = [
        ("apt-001", "Phạm Hoàng Long", "0987654321", "VPhone Flagship — Quận 1, TP.HCM", "Samsung Galaxy Z Fold 7 512GB", "2026-12-02", "14:00 – 15:00", "Trải nghiệm bản Bạc Shadow & định giá Trade-in Z Fold 5", "Hoàn tất", "2026-12-01T09:00:00.000Z"),
        ("apt-002", "Nguyễn Minh Châu", "0912334466", "VPhone Boutique — Hoàn Kiếm, Hà Nội", "iPhone 17 Pro Max 1TB VN/A", "2026-12-03", "10:00 – 11:00", "Cần kỹ thuật viên chuyển 600GB ảnh từ máy cũ", "Hoàn tất", "2026-12-02T15:20:00.000Z"),
        ("apt-003", "Trần Quốc Bảo", "0906778899", "VPhone Flagship — Quận 1, TP.HCM", "Xiaomi 15 Ultra 5G Leica", "2026-12-04", "16:00 – 17:00", "Muốn thử trực tiếp báng cầm Photography Kit", "Hoàn tất", "2026-12-03T11:10:00.000Z"),
        ("apt-004", "Lê Thu Hiền", "0975112244", "VPhone Boutique — Hoàn Kiếm, Hà Nội", "Tai Nghe B&O Beoplay EX", "2026-12-06", "15:00 – 16:00", "Nghe thử chất âm Lossless tại phòng cách âm", "Đã đặt lịch", "2026-12-05T14:00:00.000Z"),
        ("apt-005", "Đinh Tiến Đạt", "0932998811", "VPhone Lounge — Hải Châu, Đà Nẵng", "Samsung Galaxy S26 Ultra 512GB", "2026-12-07", "09:30 – 10:30", "Tư vấn gói doanh nghiệp 3 máy", "Đã đặt lịch", "2026-12-05T17:45:00.000Z"),
        ("apt-006", "Vũ Cát Tường", "0904556611", "VPhone Flagship — Quận 1, TP.HCM", "iPhone 17 Pro 256GB VN/A", "2026-12-07", "14:00 – 15:00", "So sánh màu Titan Sa Mạc và Titan Tự Nhiên", "Đã đặt lịch", "2026-12-06T08:20:00.000Z"),
        ("apt-007", "Hoàng Bách", "0918776633", "VPhone Flagship — Quận 1, TP.HCM", "Apple Watch Ultra 3 49mm", "2026-12-08", "11:00 – 12:00", "Thử dây Titan Milanese Loop cổ tay 17cm", "Chờ xác nhận", "2026-12-06T13:15:00.000Z"),
        ("apt-008", "Trương Quỳnh Anh", "0949223355", "VPhone Boutique — Hoàn Kiếm, Hà Nội", "Samsung Galaxy Z Flip 7 256GB", "2026-12-08", "16:30 – 17:30", "Thu cũ iPhone 15 Pro lên đời", "Chờ xác nhận", "2026-12-06T16:40:00.000Z"),
        ("apt-009", "Ngô Kiến Huy", "0908123987", "VPhone Lounge — Hải Châu, Đà Nẵng", "OPPO Find X8 Pro Hasselblad", "2026-12-09", "10:00 – 11:00", "", "Chờ xác nhận", "2026-12-06T19:10:00.000Z"),
    ]
    cur.executemany(
        """INSERT INTO lich_hen (
            ma, ten_khach_hang, so_dien_thoai, cua_hang, san_pham_quan_tam,
            ngay_hen, khung_gio, ghi_chu, trang_thai, ngay_tao
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        appointments,
    )

    # =========================================================================
    # 7. ARTICLES (6 Editorial Tech Journal Articles)
    # =========================================================================
    articles = [
        {
            "id": "art-periscope-2026",
            "slug": "so-sanh-camera-periscope-flagship-2026",
            "title": "So sánh camera periscope trên thế hệ Flagship 2026",
            "category": "Nhiếp ảnh Di động",
            "read_time": "6 phút đọc",
            "published_at": "04/12/2026",
            "author": "Minh Khôi · Biên tập viên VPhone",
            "excerpt": "Phân tích chuyên sâu về khả năng xử lý ánh sáng yếu, độ nổi khối và chất màu từ ống kính tiềm vọng của iPhone 17 Pro Max, Galaxy S26 Ultra và Xiaomi 15 Ultra.",
            "image": "/assets/images/editorial_flagship_journal_1794800171293.jpg",
            "paragraphs": [
                "Năm 2026 đánh dấu bước chuyển mình lớn nhất của nhiếp ảnh di động khi các ống kính tiềm vọng không còn chạy đua thông số zoom kỹ thuật số mà tập trung tuyệt đối vào kích thước cảm biến và khẩu độ quang học.",
                "Trong điều kiện ánh sáng phức tạp tại studio lẫn ngoại cảnh ban đêm, cảm biến lớn kết hợp lớp phủ thấu kính chống phản xạ giúp giữ nguyên chi tiết vùng tối mà không làm bệt màu da tự nhiên.",
                "iPhone 17 Pro Max nổi bật với tính nhất quán màu sắc giữa ba tiêu cự và khả năng quay ProRes Log 4K 120fps mượt mà. Galaxy S26 Ultra chiếm ưu thế về độ sắc nét ở tiêu cự 5x–10x, còn Xiaomi 15 Ultra mang lại chất ảnh tương phản đậm chất Leica.",
            ],
        },
        {
            "id": "art-battery-longevity",
            "slug": "bi-quyet-bao-ve-tuoi-tho-pin-dien-thoai-cao-cap",
            "title": "Bí quyết bảo vệ tuổi thọ pin Silicon-Carbon & Lithium thế hệ mới",
            "category": "Kỹ thuật & Bảo dưỡng",
            "read_time": "4 phút đọc",
            "published_at": "29/11/2026",
            "author": "Hoàng Nam · Kỹ sư phần cứng VPhone",
            "excerpt": "Những thói quen sạc chuẩn xác và vai trò của bộ sạc GaN ổn định dòng điện giúp viên pin flagship duy trì trên 93% dung lượng sau 2 năm sử dụng.",
            "image": "/assets/images/product_gan_charger_1794800169757.jpg",
            "paragraphs": [
                "Nhiệt độ là kẻ thù lớn nhất đối với tuổi thọ hóa học của pin hiện đại. Việc vừa sạc công suất cao bằng bộ sạc kém chuẩn vừa xử lý tác vụ nặng khiến nhiệt độ lõi vượt 42°C.",
                "Thiết lập giới hạn sạc thông minh 85%–90% cho nhu cầu hàng ngày và sử dụng củ sạc đạt chuẩn USB-PD 3.1 PPS hoặc Qi2 chính hãng giúp điện áp đầu vào luôn ổn định.",
                "Tại VPhone, toàn bộ khách hàng sở hữu máy đều được miễn phí kiểm định chu kỳ pin và vệ sinh cổng sạc định kỳ trọn đời tại các showroom.",
            ],
        },
        {
            "id": "art-top-accessories",
            "slug": "top-5-phu-kien-xung-tam-cho-nguoi-dung-chuyen-nghiep",
            "title": "Top 5 phụ kiện xứng tầm cho bàn làm việc & công tác doanh nhân",
            "category": "Phụ kiện Tinh tuyển",
            "read_time": "5 phút đọc",
            "published_at": "22/11/2026",
            "author": "Thảo Vy · Giám tuyển Sản phẩm",
            "excerpt": "Từ trạm sạc để bàn GaN 140W chuẩn Qi2 đến tai nghe chống ồn B&O và đồng hồ Titanium — bộ trang bị hoàn thiện trải nghiệm di động mỗi ngày.",
            "image": "/assets/images/product_anc_earbuds_1794800170549.jpg",
            "paragraphs": [
                "Một chiếc smartphone đầu bảng xứng đáng đi kèm hệ sinh thái phụ kiện có cùng ngôn ngữ thiết kế tối giản và độ hoàn thiện vật liệu cao cấp.",
                "Đứng đầu danh sách là trạm sạc để bàn GaN 140W kết hợp đế từ tính Qi2 3-in-1 giúp loại bỏ hoàn toàn dây cáp rườm rà trên bàn làm việc.",
                "Kế đến là tai nghe chống ồn chủ động chuẩn Hi-Res LDAC/aptX Adaptive tạo không gian tĩnh lặng tuyệt đối trên mọi chuyến bay đường dài.",
            ],
        },
        {
            "id": "art-foldable-executive",
            "slug": "dien-thoai-gap-2026-da-san-sang-thay-the-tablet-mini",
            "title": "Galaxy Z Fold 7 sau 30 ngày thực tế: Khi điện thoại gập đạt độ mỏng hoàn hảo",
            "category": "Đánh giá Chuyên sâu",
            "read_time": "7 phút đọc",
            "published_at": "16/11/2026",
            "author": "Quốc Tuấn · Chuyên gia Trải nghiệm",
            "excerpt": "Độ mỏng 4.2mm khi mở cùng trọng lượng nhẹ tương đương máy thanh truyền thống đã xóa bỏ rào cản cuối cùng của dòng smartphone màn hình gập.",
            "image": "/assets/images/product_galaxy_fold_1794800168759.jpg",
            "paragraphs": [
                "Trong suốt nhiều năm, độ dày và trọng lượng là lý do khiến nhiều người dùng đắn đo với điện thoại gập. Thế hệ 2026 đã giải quyết triệt để bài toán cơ khí này.",
                "Khi gập lại, màn hình phụ 6.5 inch tỷ lệ chuẩn cho cảm giác gõ phím tự nhiên không khác biệt so với Galaxy S26 Ultra.",
                "Khi mở ra 8.0 inch, khả năng chia ba cửa sổ cùng trợ lý dịch thuật tài liệu PDF trực tiếp biến thiết bị thành văn phòng di động thực thụ.",
            ],
        },
        {
            "id": "art-titanium-craft",
            "slug": "nghe-thuat-che-tac-khung-vien-titanium-tren-smartphone",
            "title": "Nghệ thuật chế tác Titanium cấp 5 trên thế hệ Flagship đương đại",
            "category": "Góc nhìn Thiết kế",
            "read_time": "5 phút đọc",
            "published_at": "10/11/2026",
            "author": "Minh Khôi · Biên tập viên VPhone",
            "excerpt": "Vì sao hợp kim Titanium Grade 5 phay xước vi điểm lại mang đến tỷ lệ độ bền trên trọng lượng vượt trội so với thép không gỉ và nhôm truyền thống?",
            "image": "/assets/images/hero_flagship_showcase_1794800168024.jpg",
            "paragraphs": [
                "Titanium Grade 5 (Ti-6Al-4V) vốn được ứng dụng trong hàng không vũ trụ và chế tác đồng hồ Thụy Sĩ nhờ độ cứng cao nhưng nhẹ hơn thép tới 45%.",
                "Quy trình hàn khuếch tán nhiệt rắn liên kết lớp vỏ Titanium bên ngoài với khung tản nhiệt nhôm tái chế bên trong giúp máy vừa sang trọng vừa tản nhiệt hiệu quả.",
            ],
        },
        {
            "id": "art-tradein-guide",
            "slug": "kinh-nghiem-thu-cu-doi-moi-len-doi-flagship-toi-uu-chi-phi",
            "title": "Hướng dẫn chuẩn bị thiết bị trước khi Thu cũ đổi mới (Trade-in) tại VPhone",
            "category": "Cẩm nang Khách hàng",
            "read_time": "4 phút đọc",
            "published_at": "02/11/2026",
            "author": "Ban Chăm sóc Khách hàng VIP",
            "excerpt": "3 bước sao lưu dữ liệu an toàn, hủy liên kết tài khoản bảo mật và nhận mức trợ giá lên đời tới 3.000.000đ chỉ trong 15 phút tại showroom.",
            "image": "/assets/images/hero_flagship_lineup.jpg",
            "paragraphs": [
                "Chương trình Trade-in tại VPhone giúp khách hàng nâng cấp lên thế hệ máy mới nhất mà không cần bận tâm việc tự rao bán máy cũ.",
                "Đội ngũ kỹ thuật viên thực hiện kiểm định minh bạch 5 bước ngay trước mặt khách hàng và hỗ trợ chuyển nguyên vẹn 100% dữ liệu WhatsApp, Zalo, iCloud/Samsung Cloud trước khi xóa trắng thiết bị cũ.",
            ],
        },
    ]

    for a in articles:
        html_c = "".join(f"<p>{p}</p>" for p in a["paragraphs"])
        cur.execute(
            """INSERT INTO bai_viet (
                ma, duong_dan, tieu_de, danh_muc, thoi_gian_doc, ngay_dang,
                tac_gia, tom_tat, noi_dung_json, noi_dung_html, anh_dai_dien, hien_thi
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)""",
            (
                a["id"],
                a["slug"],
                a["title"],
                a["category"],
                a["read_time"],
                a["published_at"],
                a["author"],
                a["excerpt"],
                json.dumps(a["paragraphs"], ensure_ascii=False),
                html_c,
                a["image"],
            ),
        )

    # =========================================================================
    # 8. MEDIA FOLDERS & MEDIA FILES (Rich File Manager Library)
    # =========================================================================
    folders = [
        ("fld-flagship", "Ảnh Sản phẩm Flagship", None, "2026-10-01T08:00:00.000Z"),
        ("fld-accessories", "Phụ kiện & Âm thanh", None, "2026-10-01T08:05:00.000Z"),
        ("fld-banners", "Banner & Tạp chí Editorial", None, "2026-10-01T08:10:00.000Z"),
        ("fld-payment", "QR Thanh toán & Biểu tượng", None, "2026-10-01T08:15:00.000Z"),
    ]
    cur.executemany(
        "INSERT INTO thu_muc (ma, ten_thu_muc, ma_thu_muc_cha, ngay_tao) VALUES (?, ?, ?, ?)",
        folders,
    )

    media_items = [
        ("mf-01", "fld-flagship", "iPhone 17 Pro Max Titanium.jpg", "/assets/images/product_iphone_titanium_1794800168385.jpg", "image/jpeg", "jpg", 626973),
        ("mf-02", "fld-flagship", "iPhone 17 Pro Studio.jpg", "/assets/images/prod_iphone_pro.jpg", "image/jpeg", "jpg", 483568),
        ("mf-03", "fld-flagship", "Samsung Galaxy S26 Ultra.jpg", "/assets/images/product_galaxy_ultra_1794800168724.jpg", "image/jpeg", "jpg", 694655),
        ("mf-04", "fld-flagship", "Samsung Galaxy Z Fold 7.jpg", "/assets/images/product_galaxy_fold_1794800168759.jpg", "image/jpeg", "jpg", 561944),
        ("mf-05", "fld-flagship", "Xiaomi 15 Ultra Leica.jpg", "/assets/images/product_android_leica_1794800169600.jpg", "image/jpeg", "jpg", 675453),
        ("mf-06", "fld-flagship", "OPPO Find X8 Ceramic.jpg", "/assets/images/prod_ceramic_phone.jpg", "image/jpeg", "jpg", 486367),
        ("mf-07", "fld-accessories", "Bộ sạc GaN 65W MagSafe.jpg", "/assets/images/product_gan_charger_1794800169757.jpg", "image/jpeg", "jpg", 686248),
        ("mf-08", "fld-accessories", "Tai nghe ANC Flagship.jpg", "/assets/images/product_anc_earbuds_1794800170549.jpg", "image/jpeg", "jpg", 577000),
        ("mf-09", "fld-accessories", "Trạm phụ kiện bàn làm việc.jpg", "/assets/images/prod_tech_accessories.jpg", "image/jpeg", "jpg", 498735),
        ("mf-10", "fld-banners", "Hero Flagship Showcase.jpg", "/assets/images/hero_flagship_showcase_1794800168024.jpg", "image/jpeg", "jpg", 579292),
        ("mf-11", "fld-banners", "Hero Flagship Lineup.jpg", "/assets/images/hero_flagship_lineup.jpg", "image/jpeg", "jpg", 555653),
        ("mf-12", "fld-banners", "Editorial Flagship Journal.jpg", "/assets/images/editorial_flagship_journal_1794800171293.jpg", "image/jpeg", "jpg", 815174),
        ("mf-13", "fld-payment", "QR VietinBank VPhone.jpg", "/assets/images/qr_vietinbank.jpg", "image/jpeg", "jpg", 38851),
        ("mf-14", "fld-payment", "QR MoMo VPhone.jpg", "/assets/images/qr_momo.jpg", "image/jpeg", "jpg", 45001),
    ]
    for mid, fid, mname, murl, mime, ext, sz in media_items:
        cur.execute(
            """INSERT INTO tep_tin (
                ma, ma_thu_muc, ten_tep, duong_dan, loai_mime, duoi_tep, kich_thuoc, chieu_rong, chieu_cao, ngay_tao
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 1200, 900, '2026-11-10T09:00:00.000Z')""",
            (mid, fid, mname, murl, mime, ext, sz),
        )

    # =========================================================================
    # 9. SITE SETTINGS (hero, videoShowcase, full storeInfo)
    # =========================================================================
    hero_cfg = {
        "eyebrow": "VPhone Flagship Boutique · Bộ Sưu Tập Cuối Năm 2026",
        "title": "VPHONE — Định Chuẩn Trải Nghiệm Di Động Đỉnh Cao",
        "subtitle": "Hệ thống phân phối ủy quyền những tuyệt tác công nghệ chính hãng nguyên seal. Cam kết nguồn gốc minh bạch, bảo hành VIP 1 đổi 1 trong 12 tháng và giao hỏa tốc 2 giờ tận tay.",
        "primaryCtaText": "Khám Phá Bộ Sưu Tập",
        "secondaryCtaText": "Đặt Lịch Trải Nghiệm",
        "image": "/assets/images/hero_flagship_showcase_1794800168024.jpg",
        "highlights": [
            "100% Chính hãng nguyên seal VAT",
            "Đặc quyền Bảo hành VIP 1 đổi 1",
            "Thu cũ đổi mới trợ giá tới 3.000.000đ",
        ],
        "isVisible": True,
    }

    video_cfg = {
        "sectionIndex": "01",
        "title": "Trải Nghiệm Thực Tế — Cận Cảnh Thế Hệ Flagship Titanium 2026",
        "subtitle": "Khám phá không gian trưng bày chuẩn Boutique, quy trình đập hộp kiểm định nguyên seal và so sánh camera thực tế từ đội ngũ chuyên gia VPhone Studio.",
        "videoUrl": "https://www.youtube.com/watch?v=MRtg6A1f2Ko",
        "thumbnailImage": "/assets/images/editorial_flagship_journal_1794800171293.jpg",
        "duration": "04:18",
        "isVisible": True,
    }

    store_info = {
        "brandName": "VPHONE BOUTIQUE",
        "philosophy": "VPhone theo đuổi triết lý kinh doanh minh bạch tuyệt đối: 100% thiết bị chính hãng nguyên seal, hóa đơn VAT đầy đủ và dịch vụ chăm sóc khách hàng chuẩn mực 5 sao từ khoảnh khắc trải nghiệm đầu tiên.",
        "showrooms": [
            {
                "name": "VPhone Flagship — Quận 1, TP.HCM",
                "address": "88 Đồng Khởi, Phường Bến Nghé, Quận 1, TP.HCM",
                "phone": "1800 6868 (Nhánh 101)",
            },
            {
                "name": "VPhone Boutique — Hoàn Kiếm, Hà Nội",
                "address": "26 Tràng Tiền, Quận Hoàn Kiếm, Hà Nội",
                "phone": "1800 6868 (Nhánh 102)",
            },
            {
                "name": "VPhone Lounge — Hải Châu, Đà Nẵng",
                "address": "168 Bạch Đằng, Quận Hải Châu, TP. Đà Nẵng",
                "phone": "1800 6868 (Nhánh 103)",
            },
        ],
        "hours": "08:30 – 21:30 (Tất cả các ngày trong tuần)",
        "hotline": "1800 6868",
        "zaloLabel": "Zalo Official VPhone VIP (0988 686 868)",
        "email": "concierge@vphone.vn",
        "policies": [
            {
                "id": "pol-warranty",
                "title": "Chính sách bảo hành VIP 1 đổi 1",
                "summary": "Đặc quyền bảo hành 1 đổi 1 trong 12 tháng tại toàn hệ thống VPhone trên toàn quốc.",
                "details": [
                    "Đổi ngay máy mới nguyên seal tương đương trong 30 ngày đầu nếu phát sinh lỗi phần cứng từ nhà sản xuất.",
                    "Cung cấp máy flagship dùng tạm miễn phí trong suốt thời gian chờ trung tâm bảo hành ủy quyền xử lý.",
                    "Miễn phí vệ sinh máy, khử khuẩn UV và kiểm tra sức khỏe pin trọn đời thiết bị.",
                ],
            },
            {
                "id": "pol-tradein",
                "title": "Thu cũ đổi mới (Trade-in trợ giá 3 triệu)",
                "summary": "Định giá minh bạch trong 5 phút, hỗ trợ sao lưu chuyển dữ liệu an toàn 100%.",
                "details": [
                    "Thu đổi các dòng iPhone, Samsung Galaxy S/Z và Android Flagship với khung giá niêm yết công khai.",
                    "Trợ giá thêm tới 3.000.000đ khi nâng cấp lên iPhone 17 Series, Galaxy S26 Ultra hoặc Z Fold 7.",
                    "Kỹ thuật viên hỗ trợ chuyển trọn vẹn dữ liệu Zalo, iCloud, hình ảnh và xóa trắng bảo mật thiết bị cũ.",
                ],
            },
            {
                "id": "pol-installment",
                "title": "Trả góp 0% lãi suất đa phương thức",
                "summary": "Kỳ hạn linh hoạt 6 – 12 tháng qua 28 ngân hàng mà không phát sinh chi phí ẩn.",
                "details": [
                    "Áp dụng cho mọi đơn hàng từ 3.000.000đ qua thẻ tín dụng quốc tế Visa / MasterCard / JCB.",
                    "Hỗ trợ kết hợp vừa Thu cũ đổi mới vừa trả góp 0% phần chênh lệch còn lại.",
                    "Xét duyệt hồ sơ trực tuyến chỉ trong 10 phút hoặc quẹt thẻ trực tiếp tại nhà khi nhận hàng.",
                ],
            },
            {
                "id": "pol-shipping",
                "title": "Giao hỏa tốc 2H bởi Kỹ thuật viên",
                "summary": "Trải nghiệm bàn giao chuẩn phòng VIP ngay tại nhà hoặc văn phòng của quý khách.",
                "details": [
                    "Miễn phí giao hỏa tốc trong vòng 2 giờ tại nội thành Hà Nội, Đà Nẵng và TP.HCM.",
                    "Nhân viên kỹ thuật trực tiếp mang máy nguyên seal, hỗ trợ dán kính chống phản xạ và cài đặt tại chỗ.",
                    "Vận chuyển toàn quốc có bảo hiểm 100% giá trị hàng hóa trong 24–48 giờ.",
                ],
            },
        ],
    }

    cur.executemany(
        "INSERT INTO cau_hinh (ten_khoa, gia_tri_json) VALUES (?, ?)",
        [
            ("hero", json.dumps(hero_cfg, ensure_ascii=False)),
            ("videoShowcase", json.dumps(video_cfg, ensure_ascii=False)),
            ("storeInfo", json.dumps(store_info, ensure_ascii=False)),
        ],
    )

    conn.commit()
    conn.close()
    print("SEED_SUCCESS")


if __name__ == "__main__":
    main()

