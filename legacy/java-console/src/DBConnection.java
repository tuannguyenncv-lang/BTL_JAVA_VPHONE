import java.io.FileInputStream;
import java.io.IOException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Properties;

/**
 * Quản lý kết nối JDBC tới SQLite Database (hoặc Oracle nếu cần).
 * Cấu hình đọc từ file db.properties hoặc biến môi trường DB_URL.
 * Mặc định: jdbc:sqlite:vphone.db
 */
public final class DBConnection {
    private static final String url;
    private static final String user;
    private static final String password;

    static {
        Properties p = new Properties();
        try (FileInputStream in = new FileInputStream("db.properties")) {
            p.load(in);
        } catch (IOException e) {
            // không có file cấu hình: dùng giá trị mặc định
        }

        String envUrl = System.getenv("DB_URL");
        String tuDat = (envUrl != null && !envUrl.trim().isEmpty()) ? envUrl.trim() : p.getProperty("db.url", "").trim();
        if (!tuDat.isEmpty()) {
            url = tuDat;
        } else {
            String host = p.getProperty("db.host", "").trim();
            if (!host.isEmpty()) {
                String port = p.getProperty("db.port", "1521").trim();
                String service = p.getProperty("db.service", "freepdb1").trim();
                url = "jdbc:oracle:thin:@//" + host + ":" + port + "/" + service;
            } else {
                url = "jdbc:sqlite:vphone.db";
            }
        }

        user = p.getProperty("db.user", "").trim();
        password = p.getProperty("db.password", "");

        try {
            if (url.startsWith("jdbc:sqlite:")) {
                Class.forName("org.sqlite.JDBC");
            } else if (url.startsWith("jdbc:oracle:")) {
                Class.forName("oracle.jdbc.OracleDriver");
            }
        } catch (ClassNotFoundException e) {
            System.err.println("Chua tim thay driver JDBC phu hop: " + e.getMessage());
        }
    }

    private DBConnection() { }

    public static String moTa() {
        return url + (!user.isEmpty() ? " (user " + user + ")" : "");
    }

    /** Mở một kết nối mới tới CSDL. */
    public static Connection layKetNoi() {
        try {
            Connection c;
            if (url.startsWith("jdbc:sqlite:")) {
                c = DriverManager.getConnection(url);
                try (Statement st = c.createStatement()) {
                    st.execute("PRAGMA foreign_keys = ON;");
                }
            } else {
                c = DriverManager.getConnection(url, user, password);
            }
            return c;
        } catch (SQLException e) {
            throw new DataAccessException("Khong ket noi duoc CSDL (" + url + "): "
                    + e.getMessage() + goiY(e), e);
        }
    }

    /** Thông tin máy chủ, phiên bản CSDL và driver đang dùng. */
    public static String thongTin() {
        try (Connection c = layKetNoi()) {
            java.sql.DatabaseMetaData md = c.getMetaData();
            StringBuilder sb = new StringBuilder();
            sb.append("Ket noi thanh cong den: ").append(moTa()).append('\n');
            sb.append("May chu : ").append(md.getDatabaseProductName()).append(" - ")
              .append(md.getDatabaseProductVersion() != null ? md.getDatabaseProductVersion().replace('\n', ' ') : "").append('\n');
            sb.append("Driver  : ").append(md.getDriverName()).append(' ').append(md.getDriverVersion());
            return sb.toString();
        } catch (SQLException e) {
            throw new DataAccessException("Khong doc duoc thong tin may chu: " + e.getMessage(), e);
        }
    }

    /** Vi phạm ràng buộc khóa ngoại (xóa dòng cha còn dòng con). */
    public static boolean laLoiKhoaNgoai(SQLException e) {
        String msg = e.getMessage() != null ? e.getMessage().toUpperCase() : "";
        return e instanceof java.sql.SQLIntegrityConstraintViolationException
                || e.getErrorCode() == 2292 || e.getErrorCode() == 2291 || e.getErrorCode() == 19
                || msg.contains("FOREIGN KEY")
                || (e.getSQLState() != null && e.getSQLState().startsWith("23"));
    }

    private static String goiY(SQLException e) {
        String m = e.getMessage() == null ? "" : e.getMessage();
        if (m.contains("No suitable driver")) {
            return "\n   Goi y: chua co driver JDBC trong lib/.";
        }
        return "";
    }
}
