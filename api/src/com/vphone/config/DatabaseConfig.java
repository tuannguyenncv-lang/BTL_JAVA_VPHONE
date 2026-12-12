package com.vphone.config;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.vphone.util.JsonUtils;
import java.io.File;
import java.nio.file.Files;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.List;
import java.util.Map;

/**
 * Database Configuration & Connection Manager.
 * Designed with standard ANSI SQL so switching to Oracle Database only requires
 * changing the JDBC driver and connection URL.
 */
public class DatabaseConfig {

    private static final String DEFAULT_DB_PATH = "data/vphone.db";
    private static String dbUrl = initDbUrl();
    private static String dbUser = System.getenv("DB_USER");
    private static String dbPass = System.getenv("DB_PASS");
    private static Connection connection;

    private static String initDbUrl() {
        String env = System.getenv("DB_URL");
        if (env != null && !env.trim().isEmpty()) {
            return env.trim();
        }
        return "jdbc:sqlite:" + DEFAULT_DB_PATH;
    }

    public static boolean isOracle() {
        return dbUrl != null && dbUrl.startsWith("jdbc:oracle:");
    }

    public static String limitClause(int n) {
        return isOracle() ? (" FETCH FIRST " + n + " ROWS ONLY") : (" LIMIT " + n);
    }

    public static synchronized Connection getConnection() throws SQLException {
        if (connection == null || connection.isClosed()) {
            if (isOracle()) {
                String u = (dbUser != null && !dbUser.isBlank()) ? dbUser.trim() : "vphone";
                String p = (dbPass != null) ? dbPass : "vphone123";
                connection = DriverManager.getConnection(dbUrl, u, p);
            } else {
                new File("data").mkdirs();
                connection = DriverManager.getConnection(dbUrl);
                if (dbUrl.startsWith("jdbc:sqlite:")) {
                    try (Statement st = connection.createStatement()) {
                        st.execute("PRAGMA journal_mode = WAL;");
                        st.execute("PRAGMA synchronous = NORMAL;");
                        st.execute("PRAGMA foreign_keys = ON;");
                    }
                }
            }
        }
        return connection;
    }

    private static void execDdl(Statement st, String sql) throws SQLException {
        if (!isOracle()) {
            st.execute(sql);
            return;
        }
        String oraSql = sql.trim();
        if (oraSql.endsWith(";")) oraSql = oraSql.substring(0, oraSql.length() - 1);
        oraSql = oraSql
            .replace("CREATE TABLE IF NOT EXISTS ", "CREATE TABLE ")
            .replace(" ADD COLUMN ", " ADD ")
            .replace("VARCHAR(", "VARCHAR2(")
            .replace("BIGINT", "NUMBER(19)")
            .replace(" INT ", " NUMBER(10) ")
            .replace(" INT,", " NUMBER(10),")
            .replace(" TEXT", " CLOB");
        try {
            st.execute(oraSql);
        } catch (SQLException e) {
            int code = e.getErrorCode();
            // ORA-00955: name already used by existing object; ORA-01430: column already exists
            if (code != 955 && code != 1430) {
                throw e;
            }
        }
    }

    public static void setDbUrl(String url) {
        dbUrl = url;
        connection = null;
    }

    public static synchronized void initDatabase() {
        try {
            Connection c = getConnection();
            try (Statement st = c.createStatement()) {
                // 1. Products table (SAN_PHAM)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS san_pham (
                        ma VARCHAR(64) PRIMARY KEY,
                        duong_dan VARCHAR(255),
                        ten_san_pham VARCHAR(255) NOT NULL,
                        thuong_hieu VARCHAR(128) NOT NULL,
                        danh_muc VARCHAR(64) NOT NULL,
                        gia_ban BIGINT NOT NULL,
                        gia_goc BIGINT,
                        nhan_trang_thai VARCHAR(128),
                        anh_dai_dien TEXT,
                        thu_vien_anh_json TEXT,
                        dung_luong_json TEXT,
                        mau_sac_json TEXT,
                        mo_ta TEXT,
                        mo_ta_html TEXT,
                        thong_so_json TEXT,
                        con_hang INT DEFAULT 1,
                        hien_thi INT DEFAULT 1,
                        ngay_tao VARCHAR(64),
                        so_luong_ton INT DEFAULT 10,
                        gia_von BIGINT DEFAULT 0,
                        ma_nha_cung_cap VARCHAR(64)
                    );
                """);

                // 2. Brands table (THUONG_HIEU)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS thuong_hieu (
                        ma VARCHAR(64) PRIMARY KEY,
                        ten_thuong_hieu VARCHAR(128) NOT NULL,
                        mo_ta_ngan VARCHAR(255),
                        ma_danh_muc VARCHAR(64) NOT NULL,
                        anh_dai_dien TEXT,
                        hien_thi INT DEFAULT 1
                    );
                """);

                // 3. Articles table (BAI_VIET)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS bai_viet (
                        ma VARCHAR(64) PRIMARY KEY,
                        duong_dan VARCHAR(255),
                        tieu_de VARCHAR(255) NOT NULL,
                        danh_muc VARCHAR(128),
                        thoi_gian_doc VARCHAR(64),
                        ngay_dang VARCHAR(64),
                        tac_gia VARCHAR(128),
                        tom_tat TEXT,
                        noi_dung_json TEXT,
                        noi_dung_html TEXT,
                        anh_dai_dien TEXT,
                        hien_thi INT DEFAULT 1
                    );
                """);

                // 4. Orders table (DON_HANG)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS don_hang (
                        ma VARCHAR(64) PRIMARY KEY,
                        ma_don_hang VARCHAR(64) NOT NULL,
                        ma_khach_hang VARCHAR(64),
                        ten_khach_hang VARCHAR(128) NOT NULL,
                        so_dien_thoai VARCHAR(32) NOT NULL,
                        dia_chi TEXT NOT NULL,
                        phuong_thuc_tt VARCHAR(64) NOT NULL,
                        phuong_thuc_gh VARCHAR(64) DEFAULT 'Giao hỏa tốc 2H',
                        trang_thai_tt VARCHAR(32) DEFAULT 'UNPAID',
                        ma_giao_dich VARCHAR(128),
                        ngay_thanh_toan VARCHAR(64),
                        ghi_chu TEXT,
                        danh_sach_sp_json TEXT NOT NULL,
                        tam_tinh BIGINT NOT NULL,
                        phi_van_chuyen BIGINT NOT NULL,
                        tong_tien BIGINT NOT NULL,
                        trang_thai VARCHAR(64) NOT NULL,
                        ngay_tao VARCHAR(64) NOT NULL
                    );
                """);

                // 5. Appointments table (LICH_HEN)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS lich_hen (
                        ma VARCHAR(64) PRIMARY KEY,
                        ten_khach_hang VARCHAR(128) NOT NULL,
                        so_dien_thoai VARCHAR(32) NOT NULL,
                        cua_hang VARCHAR(255) NOT NULL,
                        san_pham_quan_tam VARCHAR(255) NOT NULL,
                        ngay_hen VARCHAR(64) NOT NULL,
                        khung_gio VARCHAR(64) NOT NULL,
                        ghi_chu TEXT,
                        trang_thai VARCHAR(64) NOT NULL,
                        ngay_tao VARCHAR(64) NOT NULL
                    );
                """);

                // 6. Site Settings table (CAU_HINH)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS cau_hinh (
                        ten_khoa VARCHAR(64) PRIMARY KEY,
                        gia_tri_json TEXT NOT NULL
                    );
                """);

                // 7. Media folders & files (THU_MUC & TEP_TIN)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS thu_muc (
                        ma VARCHAR(64) PRIMARY KEY,
                        ten_thu_muc VARCHAR(255) NOT NULL,
                        ma_thu_muc_cha VARCHAR(64),
                        ngay_tao VARCHAR(64)
                    );
                """);
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS tep_tin (
                        ma VARCHAR(64) PRIMARY KEY,
                        ma_thu_muc VARCHAR(64),
                        ten_tep VARCHAR(255) NOT NULL,
                        duong_dan TEXT NOT NULL,
                        loai_mime VARCHAR(64),
                        duoi_tep VARCHAR(32),
                        kich_thuoc BIGINT,
                        chieu_rong INT,
                        chieu_cao INT,
                        ngay_tao VARCHAR(64)
                    );
                """);

                // 8. User sessions & audit (PHIEN_QUAN_TRI & NHAT_KY)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS phien_quan_tri (
                        ma_phien VARCHAR(128) PRIMARY KEY,
                        ten_dang_nhap VARCHAR(64) NOT NULL,
                        het_han_luc BIGINT NOT NULL
                    );
                """);
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS nhat_ky (
                        ma VARCHAR(64) PRIMARY KEY,
                        nguoi_thuc_hien VARCHAR(64) NOT NULL,
                        hanh_dong VARCHAR(128) NOT NULL,
                        loai_doi_tuong VARCHAR(64),
                        ma_doi_tuong VARCHAR(64),
                        chi_tiet TEXT,
                        ngay_tao VARCHAR(64) NOT NULL
                    );
                """);

                // 9. Suppliers table (NHA_CUNG_CAP)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS nha_cung_cap (
                        ma VARCHAR(64) PRIMARY KEY,
                        ma_ncc VARCHAR(64) NOT NULL,
                        ten_ncc VARCHAR(255) NOT NULL,
                        nguoi_lien_he VARCHAR(128),
                        so_dien_thoai VARCHAR(32),
                        email VARCHAR(128),
                        dia_chi TEXT,
                        ma_so_thue VARCHAR(64),
                        tai_khoan_nh VARCHAR(128),
                        ghi_chu TEXT,
                        trang_thai VARCHAR(64) DEFAULT 'Đang hợp tác',
                        ngay_tao VARCHAR(64) NOT NULL
                    );
                """);

                // 10. Import Receipts table (PHIEU_NHAP)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS phieu_nhap (
                        ma VARCHAR(64) PRIMARY KEY,
                        ma_phieu_nhap VARCHAR(64) NOT NULL,
                        ma_nha_cung_cap VARCHAR(64) NOT NULL,
                        ten_nha_cung_cap VARCHAR(255) NOT NULL,
                        danh_sach_sp_json TEXT NOT NULL,
                        tong_so_luong INT NOT NULL,
                        tong_tien BIGINT NOT NULL,
                        da_thanh_toan BIGINT DEFAULT 0,
                        trang_thai_tt VARCHAR(64) DEFAULT 'Đã thanh toán',
                        trang_thai VARCHAR(64) DEFAULT 'Hoàn tất',
                        kho_nhap VARCHAR(255),
                        ghi_chu TEXT,
                        ngay_tao VARCHAR(64) NOT NULL
                    );
                """);

                // 11. Customer accounts & sessions (KHACH_HANG & PHIEN_KHACH_HANG)
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS khach_hang (
                        ma VARCHAR(64) PRIMARY KEY,
                        ho_ten VARCHAR(128) NOT NULL,
                        so_dien_thoai VARCHAR(32) NOT NULL UNIQUE,
                        email VARCHAR(128),
                        mat_khau_bam VARCHAR(255) NOT NULL,
                        dia_chi TEXT,
                        vai_tro VARCHAR(32) DEFAULT 'KHACH_HANG',
                        ngay_tao VARCHAR(64) NOT NULL,
                        ngay_cap_nhat VARCHAR(64)
                    );
                """);
                try { execDdl(st, "ALTER TABLE khach_hang ADD COLUMN vai_tro VARCHAR(32) DEFAULT 'KHACH_HANG'"); } catch (SQLException ignored) {}
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS phien_khach_hang (
                        ma_phien VARCHAR(128) PRIMARY KEY,
                        ma_khach_hang VARCHAR(64) NOT NULL,
                        het_han_luc BIGINT NOT NULL
                    );
                """);
            }

            seedIfEmpty();
            seedSuppliersIfEmpty();
            seedDefaultCustomerIfEmpty();
            System.out.println("[DatabaseConfig] Database initialized successfully at " + dbUrl);
        } catch (Exception e) {
            System.err.println("[DatabaseConfig] Error initializing database: " + e.getMessage());
            e.printStackTrace();
        }
    }

    private static void seedSuppliersIfEmpty() {
        try {
            Connection c = getConnection();
            try (Statement st = c.createStatement();
                 ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM nha_cung_cap")) {
                if (rs.next() && rs.getInt(1) > 0) {
                    return;
                }
            }
            String sql = """
                INSERT INTO nha_cung_cap (
                    ma, ma_ncc, ten_ncc, nguoi_lien_he, so_dien_thoai, email, dia_chi, ma_so_thue, tai_khoan_nh, ghi_chu, trang_thai, ngay_tao
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """;
            Object[][] seeds = {
                {
                    "sup-apple-vn", "NCC-001", "Apple Vietnam Distribution",
                    "Nguyễn Minh Tuấn", "0901234567", "b2b@apple-vn-dist.vn",
                    "Tòa nhà Deutsches Haus, 33 Lê Duẩn, Quận 1, TP.HCM",
                    "0314567890", "Vietcombank - 0071001234567",
                    "Nhà phân phối ủy quyền chính hãng iPhone & phụ kiện MagSafe VN/A",
                    "Đang hợp tác", "2026-11-01T08:00:00.000Z"
                },
                {
                    "sup-samsung-vina", "NCC-002", "Công ty Điện tử Samsung Vina",
                    "Trần Thu Hà", "0908889999", "partner@samsungvina.vn",
                    "Bitexco Financial Tower, 2 Hải Triều, Quận 1, TP.HCM",
                    "0301239876", "BIDV - 12010000998877",
                    "Nguồn hàng Galaxy S Ultra & Z Series chính hãng SSVN",
                    "Đang hợp tác", "2026-11-02T09:00:00.000Z"
                },
                {
                    "sup-digiworld", "NCC-003", "Công ty CP Thế Giới Số (Digiworld)",
                    "Lê Hoàng Bách", "0913456789", "sales@dgw.com.vn",
                    "195-197 Nguyễn Thái Bình, Quận 1, TP.HCM",
                    "0302888999", "VietinBank - 113002889966",
                    "Phân phối Xiaomi Flagship Leica & phụ kiện GaN cao cấp",
                    "Đang hợp tác", "2026-11-05T10:30:00.000Z"
                }
            };
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                for (Object[] row : seeds) {
                    for (int i = 0; i < row.length; i++) {
                        ps.setObject(i + 1, row[i]);
                    }
                    ps.executeUpdate();
                }
            }
        } catch (Exception e) {
            System.err.println("[DatabaseConfig] Error seeding suppliers: " + e.getMessage());
        }
    }

    private static void seedIfEmpty() {
        try {
            Connection c = getConnection();
            try (Statement st = c.createStatement();
                 ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM san_pham")) {
                if (rs.next() && rs.getInt(1) > 0) {
                    return; // Already seeded
                }
            }

            File seedFile = new File("api/resources/seed-vphone.json");
            if (!seedFile.exists()) {
                seedFile = new File("seed-vphone.json");
            }
            if (!seedFile.exists()) {
                System.out.println("[DatabaseConfig] No seed file found at " + seedFile.getAbsolutePath());
                return;
            }

            String content = Files.readString(seedFile.toPath());
            JsonObject root = JsonParser.parseString(content).getAsJsonObject();

            // Seed settings
            if (root.has("hero")) {
                setSetting(c, "hero", root.get("hero").toString());
            }
            if (root.has("videoShowcase")) {
                setSetting(c, "videoShowcase", root.get("videoShowcase").toString());
            }
            if (root.has("storeInfo")) {
                setSetting(c, "storeInfo", root.get("storeInfo").toString());
            }

            // Seed brands
            if (root.has("brands")) {
                List<Map<String, Object>> brands = JsonUtils.fromJson(root.get("brands").toString(), List.class);
                String sql = "INSERT INTO thuong_hieu (ma, ten_thuong_hieu, mo_ta_ngan, ma_danh_muc, anh_dai_dien, hien_thi) VALUES (?, ?, ?, ?, ?, ?)";
                try (PreparedStatement ps = c.prepareStatement(sql)) {
                    for (Map<String, Object> b : brands) {
                        ps.setString(1, (String) b.get("id"));
                        ps.setString(2, (String) b.get("name"));
                        ps.setString(3, (String) b.get("subtitle"));
                        ps.setString(4, (String) b.get("categoryKey"));
                        ps.setString(5, (String) b.get("image"));
                        ps.setInt(6, Boolean.TRUE.equals(b.get("isVisible")) ? 1 : 0);
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }
            }

            // Seed products
            if (root.has("products")) {
                List<Map<String, Object>> products = JsonUtils.fromJson(root.get("products").toString(), List.class);
                String sql = """
                    INSERT INTO san_pham (
                        ma, duong_dan, ten_san_pham, thuong_hieu, danh_muc, gia_ban, gia_goc, nhan_trang_thai,
                        anh_dai_dien, dung_luong_json, mau_sac_json, mo_ta, thong_so_json, con_hang, hien_thi, ngay_tao
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
                try (PreparedStatement ps = c.prepareStatement(sql)) {
                    for (Map<String, Object> p : products) {
                        String name = (String) p.get("name");
                        String slug = p.get("slug") != null ? (String) p.get("slug") : com.vphone.dao.ProductDao.toSlug(name);
                        ps.setString(1, (String) p.get("id"));
                        ps.setString(2, slug);
                        ps.setString(3, name);
                        ps.setString(4, (String) p.get("brand"));
                        ps.setString(5, (String) p.get("category"));
                        ps.setLong(6, ((Number) p.get("price")).longValue());
                        if (p.get("originalPrice") != null) {
                            ps.setLong(7, ((Number) p.get("originalPrice")).longValue());
                        } else {
                            ps.setNull(7, java.sql.Types.BIGINT);
                        }
                        ps.setString(8, (String) p.get("statusNote"));
                        ps.setString(9, (String) p.get("image"));
                        ps.setString(10, JsonUtils.toJson(p.get("storages")));
                        ps.setString(11, JsonUtils.toJson(p.get("colors")));
                        ps.setString(12, (String) p.get("description"));
                        ps.setString(13, JsonUtils.toJson(p.get("specs")));
                        ps.setInt(14, Boolean.TRUE.equals(p.get("inStock")) ? 1 : 0);
                        ps.setInt(15, Boolean.TRUE.equals(p.get("isVisible")) ? 1 : 0);
                        ps.setString(16, java.time.Instant.now().toString());
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }
            }

            // Seed articles
            if (root.has("articles")) {
                List<Map<String, Object>> articles = JsonUtils.fromJson(root.get("articles").toString(), List.class);
                String sql = """
                    INSERT INTO bai_viet (
                        ma, duong_dan, tieu_de, danh_muc, thoi_gian_doc, ngay_dang, tac_gia, tom_tat, noi_dung_json, anh_dai_dien, hien_thi
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
                try (PreparedStatement ps = c.prepareStatement(sql)) {
                    for (Map<String, Object> a : articles) {
                        String title = (String) a.get("title");
                        String slug = a.get("slug") != null ? (String) a.get("slug") : com.vphone.dao.ArticleDao.toSlug(title);
                        ps.setString(1, (String) a.get("id"));
                        ps.setString(2, slug);
                        ps.setString(3, title);
                        ps.setString(4, (String) a.get("category"));
                        ps.setString(5, (String) a.get("readTime"));
                        ps.setString(6, (String) a.get("publishedAt"));
                        ps.setString(7, (String) a.get("author"));
                        ps.setString(8, (String) a.get("excerpt"));
                        ps.setString(9, JsonUtils.toJson(a.get("content")));
                        ps.setString(10, (String) a.get("image"));
                        ps.setInt(11, Boolean.TRUE.equals(a.get("isVisible")) ? 1 : 0);
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }
            }

            // Seed sample orders
            if (root.has("orders")) {
                List<Map<String, Object>> orders = JsonUtils.fromJson(root.get("orders").toString(), List.class);
                String sql = """
                    INSERT INTO don_hang (
                        ma, ma_don_hang, ten_khach_hang, so_dien_thoai, dia_chi, phuong_thuc_tt,
                        phuong_thuc_gh, trang_thai_tt, ghi_chu, danh_sach_sp_json, tam_tinh,
                        phi_van_chuyen, tong_tien, trang_thai, ngay_tao
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
                try (PreparedStatement ps = c.prepareStatement(sql)) {
                    for (Map<String, Object> o : orders) {
                        String pMethod = String.valueOf(o.get("paymentMethod"));
                        String pStatus = "Chuyển khoản".equals(pMethod) ? "PAID" : "UNPAID";
                        ps.setString(1, (String) o.get("id"));
                        ps.setString(2, (String) o.get("orderCode"));
                        ps.setString(3, (String) o.get("customerName"));
                        ps.setString(4, (String) o.get("customerPhone"));
                        ps.setString(5, (String) o.get("customerAddress"));
                        ps.setString(6, pMethod);
                        ps.setString(7, "Giao hỏa tốc 2H");
                        ps.setString(8, pStatus);
                        ps.setString(9, (String) o.getOrDefault("note", ""));
                        ps.setString(10, JsonUtils.toJson(o.get("items")));
                        ps.setLong(11, ((Number) o.get("subtotal")).longValue());
                        ps.setLong(12, ((Number) o.get("shippingFee")).longValue());
                        ps.setLong(13, ((Number) o.get("totalAmount")).longValue());
                        ps.setString(14, (String) o.get("status"));
                        ps.setString(15, (String) o.get("createdAt"));
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }
            }

            // Seed sample appointments
            if (root.has("appointments")) {
                List<Map<String, Object>> appointments = JsonUtils.fromJson(root.get("appointments").toString(), List.class);
                String sql = """
                    INSERT INTO lich_hen (
                        ma, ten_khach_hang, so_dien_thoai, cua_hang, san_pham_quan_tam,
                        ngay_hen, khung_gio, ghi_chu, trang_thai, ngay_tao
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
                try (PreparedStatement ps = c.prepareStatement(sql)) {
                    for (Map<String, Object> ap : appointments) {
                        ps.setString(1, (String) ap.get("id"));
                        ps.setString(2, (String) ap.get("customerName"));
                        ps.setString(3, (String) ap.get("customerPhone"));
                        ps.setString(4, (String) ap.get("showroom"));
                        ps.setString(5, (String) ap.get("productInterest"));
                        ps.setString(6, (String) ap.get("date"));
                        ps.setString(7, (String) ap.get("timeSlot"));
                        ps.setString(8, (String) ap.getOrDefault("note", ""));
                        ps.setString(9, (String) ap.get("status"));
                        ps.setString(10, (String) ap.get("createdAt"));
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }
            }

            // Seed default media folders
            try (PreparedStatement ps = c.prepareStatement("INSERT INTO thu_muc (ma, ten_thu_muc, ma_thu_muc_cha, ngay_tao) VALUES (?, ?, ?, ?)")) {
                ps.setString(1, "fld-banners"); ps.setString(2, "Banners"); ps.setString(3, null); ps.setString(4, java.time.Instant.now().toString()); ps.addBatch();
                ps.setString(1, "fld-products"); ps.setString(2, "Sản phẩm"); ps.setString(3, null); ps.setString(4, java.time.Instant.now().toString()); ps.addBatch();
                ps.setString(1, "fld-articles"); ps.setString(2, "Tạp chí"); ps.setString(3, null); ps.setString(4, java.time.Instant.now().toString()); ps.addBatch();
                ps.executeBatch();
            }

            System.out.println("[DatabaseConfig] Database seeded successfully from " + seedFile.getName());
        } catch (Exception e) {
            System.err.println("[DatabaseConfig] Error during seeding: " + e.getMessage());
        }
    }

    private static void seedDefaultCustomerIfEmpty() {
        try {
            Connection c = getConnection();
            try (Statement st = c.createStatement();
                 ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM khach_hang")) {
                if (rs.next() && rs.getInt(1) > 0) {
                    return;
                }
            }
            String sql = """
                INSERT INTO khach_hang (
                    ma, ho_ten, so_dien_thoai, email, mat_khau_bam, dia_chi, ngay_tao, ngay_cap_nhat
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """;
            String now = java.time.Instant.now().toString();
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                ps.setString(1, "cust-demo-001");
                ps.setString(2, "Nguyễn Văn An");
                ps.setString(3, "0900000002");
                ps.setString(4, "khach@vphone.vn");
                ps.setString(5, com.vphone.service.CustomerService.hashPassword("123456"));
                ps.setString(6, "26 Tràng Tiền, Quận Hoàn Kiếm, Hà Nội");
                ps.setString(7, now);
                ps.setString(8, now);
                ps.executeUpdate();
            }
        } catch (Exception e) {
            System.err.println("[DatabaseConfig] Error seeding default customer: " + e.getMessage());
        }
    }

    private static void setSetting(Connection c, String key, String val) throws SQLException {
        try (PreparedStatement up = c.prepareStatement("UPDATE cau_hinh SET gia_tri_json = ? WHERE ten_khoa = ?")) {
            up.setString(1, val);
            up.setString(2, key);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement("INSERT INTO cau_hinh (ten_khoa, gia_tri_json) VALUES (?, ?)")) {
            ins.setString(1, key);
            ins.setString(2, val);
            ins.executeUpdate();
        }
    }
}
