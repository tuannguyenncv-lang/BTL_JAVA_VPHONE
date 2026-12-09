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
                // 1. Products table
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS products (
                        id VARCHAR(64) PRIMARY KEY,
                        slug VARCHAR(255),
                        name VARCHAR(255) NOT NULL,
                        brand VARCHAR(128) NOT NULL,
                        category VARCHAR(64) NOT NULL,
                        price BIGINT NOT NULL,
                        original_price BIGINT,
                        status_note VARCHAR(128),
                        image TEXT,
                        gallery_json TEXT,
                        storages_json TEXT,
                        colors_json TEXT,
                        description TEXT,
                        html_description TEXT,
                        specs_json TEXT,
                        in_stock INT DEFAULT 1,
                        is_visible INT DEFAULT 1,
                        created_at VARCHAR(64)
                    );
                """);

                String[] productMigrations = {
                    "ALTER TABLE products ADD COLUMN slug VARCHAR(255)",
                    "ALTER TABLE products ADD COLUMN gallery_json TEXT",
                    "ALTER TABLE products ADD COLUMN html_description TEXT",
                    "ALTER TABLE products ADD COLUMN stock_quantity INT DEFAULT 10",
                    "ALTER TABLE products ADD COLUMN cost_price BIGINT DEFAULT 0",
                    "ALTER TABLE products ADD COLUMN supplier_id VARCHAR(64)"
                };
                for (String mig : productMigrations) {
                    try { execDdl(st, mig); } catch (SQLException ignored) {}
                }

                // 2. Brands table
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS brands (
                        id VARCHAR(64) PRIMARY KEY,
                        name VARCHAR(128) NOT NULL,
                        subtitle VARCHAR(255),
                        category_key VARCHAR(64) NOT NULL,
                        image TEXT,
                        is_visible INT DEFAULT 1
                    );
                """);

                // 3. Articles table
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS articles (
                        id VARCHAR(64) PRIMARY KEY,
                        slug VARCHAR(255),
                        title VARCHAR(255) NOT NULL,
                        category VARCHAR(128),
                        read_time VARCHAR(64),
                        published_at VARCHAR(64),
                        author VARCHAR(128),
                        excerpt TEXT,
                        content_json TEXT,
                        html_content TEXT,
                        image TEXT,
                        is_visible INT DEFAULT 1
                    );
                """);

                String[] articleMigrations = {
                    "ALTER TABLE articles ADD COLUMN slug VARCHAR(255)",
                    "ALTER TABLE articles ADD COLUMN html_content TEXT"
                };
                for (String mig : articleMigrations) {
                    try { execDdl(st, mig); } catch (SQLException ignored) {}
                }

                // 4. Orders table
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS orders (
                        id VARCHAR(64) PRIMARY KEY,
                        order_code VARCHAR(64) NOT NULL,
                        customer_name VARCHAR(128) NOT NULL,
                        customer_phone VARCHAR(32) NOT NULL,
                        customer_address TEXT NOT NULL,
                        payment_method VARCHAR(64) NOT NULL,
                        shipping_method VARCHAR(64) DEFAULT 'Giao hỏa tốc 2H',
                        payment_status VARCHAR(32) DEFAULT 'UNPAID',
                        payment_ref VARCHAR(128),
                        paid_at VARCHAR(64),
                        note TEXT,
                        items_json TEXT NOT NULL,
                        subtotal BIGINT NOT NULL,
                        shipping_fee BIGINT NOT NULL,
                        total_amount BIGINT NOT NULL,
                        status VARCHAR(64) NOT NULL,
                        created_at VARCHAR(64) NOT NULL
                    );
                """);

                // Safe schema migration for existing orders table
                String[] orderMigrations = {
                    "ALTER TABLE orders ADD COLUMN shipping_method VARCHAR(64) DEFAULT 'Giao hỏa tốc 2H'",
                    "ALTER TABLE orders ADD COLUMN payment_status VARCHAR(32) DEFAULT 'UNPAID'",
                    "ALTER TABLE orders ADD COLUMN payment_ref VARCHAR(128)",
                    "ALTER TABLE orders ADD COLUMN paid_at VARCHAR(64)",
                    "ALTER TABLE orders ADD COLUMN customer_id VARCHAR(64)"
                };
                for (String mig : orderMigrations) {
                    try { execDdl(st, mig); } catch (SQLException ignored) {}
                }

                // 5. Appointments table
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS appointments (
                        id VARCHAR(64) PRIMARY KEY,
                        customer_name VARCHAR(128) NOT NULL,
                        customer_phone VARCHAR(32) NOT NULL,
                        showroom VARCHAR(255) NOT NULL,
                        product_interest VARCHAR(255) NOT NULL,
                        appt_date VARCHAR(64) NOT NULL,
                        time_slot VARCHAR(64) NOT NULL,
                        note TEXT,
                        status VARCHAR(64) NOT NULL,
                        created_at VARCHAR(64) NOT NULL
                    );
                """);

                // 6. Site Settings table
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS site_settings (
                        key_name VARCHAR(64) PRIMARY KEY,
                        value_json TEXT NOT NULL
                    );
                """);

                // 7. Media folders & files
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS media_folders (
                        id VARCHAR(64) PRIMARY KEY,
                        name VARCHAR(255) NOT NULL,
                        parent_id VARCHAR(64),
                        created_at VARCHAR(64)
                    );
                """);
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS media_files (
                        id VARCHAR(64) PRIMARY KEY,
                        folder_id VARCHAR(64),
                        name VARCHAR(255) NOT NULL,
                        url TEXT NOT NULL,
                        mime_type VARCHAR(64),
                        ext VARCHAR(32),
                        size_bytes BIGINT,
                        width INT,
                        height INT,
                        created_at VARCHAR(64)
                    );
                """);

                // 8. User sessions & audit
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS user_sessions (
                        token VARCHAR(128) PRIMARY KEY,
                        username VARCHAR(64) NOT NULL,
                        expires_at BIGINT NOT NULL
                    );
                """);
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS audit_logs (
                        id VARCHAR(64) PRIMARY KEY,
                        actor VARCHAR(64) NOT NULL,
                        action VARCHAR(128) NOT NULL,
                        target_type VARCHAR(64),
                        target_id VARCHAR(64),
                        details TEXT,
                        created_at VARCHAR(64) NOT NULL
                    );
                """);

                // 9. Suppliers table
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS suppliers (
                        id VARCHAR(64) PRIMARY KEY,
                        code VARCHAR(64) NOT NULL,
                        name VARCHAR(255) NOT NULL,
                        contact_person VARCHAR(128),
                        phone VARCHAR(32),
                        email VARCHAR(128),
                        address TEXT,
                        tax_code VARCHAR(64),
                        bank_account VARCHAR(128),
                        note TEXT,
                        status VARCHAR(64) DEFAULT 'Đang hợp tác',
                        created_at VARCHAR(64) NOT NULL
                    );
                """);

                // 10. Import Receipts table
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS import_receipts (
                        id VARCHAR(64) PRIMARY KEY,
                        receipt_code VARCHAR(64) NOT NULL,
                        supplier_id VARCHAR(64) NOT NULL,
                        supplier_name VARCHAR(255) NOT NULL,
                        items_json TEXT NOT NULL,
                        total_quantity INT NOT NULL,
                        total_amount BIGINT NOT NULL,
                        paid_amount BIGINT DEFAULT 0,
                        payment_status VARCHAR(64) DEFAULT 'Đã thanh toán',
                        status VARCHAR(64) DEFAULT 'Hoàn tất',
                        warehouse VARCHAR(255),
                        note TEXT,
                        created_at VARCHAR(64) NOT NULL
                    );
                """);

                // 11. Customer accounts & sessions
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS customers (
                        id VARCHAR(64) PRIMARY KEY,
                        full_name VARCHAR(128) NOT NULL,
                        phone VARCHAR(32) NOT NULL UNIQUE,
                        email VARCHAR(128),
                        password_hash VARCHAR(255) NOT NULL,
                        address TEXT,
                        created_at VARCHAR(64) NOT NULL,
                        updated_at VARCHAR(64)
                    );
                """);
                execDdl(st, """
                    CREATE TABLE IF NOT EXISTS customer_sessions (
                        token VARCHAR(128) PRIMARY KEY,
                        customer_id VARCHAR(64) NOT NULL,
                        expires_at BIGINT NOT NULL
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
                 ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM suppliers")) {
                if (rs.next() && rs.getInt(1) > 0) {
                    return;
                }
            }
            String sql = """
                INSERT INTO suppliers (
                    id, code, name, contact_person, phone, email, address, tax_code, bank_account, note, status, created_at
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
                 ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM products")) {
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
                String sql = "INSERT INTO brands (id, name, subtitle, category_key, image, is_visible) VALUES (?, ?, ?, ?, ?, ?)";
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
                    INSERT INTO products (
                        id, name, brand, category, price, original_price, status_note,
                        image, storages_json, colors_json, description, specs_json, in_stock, is_visible, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
                try (PreparedStatement ps = c.prepareStatement(sql)) {
                    for (Map<String, Object> p : products) {
                        ps.setString(1, (String) p.get("id"));
                        ps.setString(2, (String) p.get("name"));
                        ps.setString(3, (String) p.get("brand"));
                        ps.setString(4, (String) p.get("category"));
                        ps.setLong(5, ((Number) p.get("price")).longValue());
                        if (p.get("originalPrice") != null) {
                            ps.setLong(6, ((Number) p.get("originalPrice")).longValue());
                        } else {
                            ps.setNull(6, java.sql.Types.BIGINT);
                        }
                        ps.setString(7, (String) p.get("statusNote"));
                        ps.setString(8, (String) p.get("image"));
                        ps.setString(9, JsonUtils.toJson(p.get("storages")));
                        ps.setString(10, JsonUtils.toJson(p.get("colors")));
                        ps.setString(11, (String) p.get("description"));
                        ps.setString(12, JsonUtils.toJson(p.get("specs")));
                        ps.setInt(13, Boolean.TRUE.equals(p.get("inStock")) ? 1 : 0);
                        ps.setInt(14, Boolean.TRUE.equals(p.get("isVisible")) ? 1 : 0);
                        ps.setString(15, java.time.Instant.now().toString());
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }
            }

            // Seed articles
            if (root.has("articles")) {
                List<Map<String, Object>> articles = JsonUtils.fromJson(root.get("articles").toString(), List.class);
                String sql = """
                    INSERT INTO articles (
                        id, title, category, read_time, published_at, author, excerpt, content_json, image, is_visible
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
                try (PreparedStatement ps = c.prepareStatement(sql)) {
                    for (Map<String, Object> a : articles) {
                        ps.setString(1, (String) a.get("id"));
                        ps.setString(2, (String) a.get("title"));
                        ps.setString(3, (String) a.get("category"));
                        ps.setString(4, (String) a.get("readTime"));
                        ps.setString(5, (String) a.get("publishedAt"));
                        ps.setString(6, (String) a.get("author"));
                        ps.setString(7, (String) a.get("excerpt"));
                        ps.setString(8, JsonUtils.toJson(a.get("content")));
                        ps.setString(9, (String) a.get("image"));
                        ps.setInt(10, Boolean.TRUE.equals(a.get("isVisible")) ? 1 : 0);
                        ps.addBatch();
                    }
                    ps.executeBatch();
                }
            }

            // Seed default media folders
            try (PreparedStatement ps = c.prepareStatement("INSERT INTO media_folders (id, name, parent_id, created_at) VALUES (?, ?, ?, ?)")) {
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
                 ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM customers")) {
                if (rs.next() && rs.getInt(1) > 0) {
                    return;
                }
            }
            String sql = """
                INSERT INTO customers (
                    id, full_name, phone, email, password_hash, address, created_at, updated_at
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
        try (PreparedStatement up = c.prepareStatement("UPDATE site_settings SET value_json = ? WHERE key_name = ?")) {
            up.setString(1, val);
            up.setString(2, key);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement("INSERT INTO site_settings (key_name, value_json) VALUES (?, ?)")) {
            ins.setString(1, key);
            ins.setString(2, val);
            ins.executeUpdate();
        }
    }
}
