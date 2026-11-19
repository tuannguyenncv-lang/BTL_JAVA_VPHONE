import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

/** Tạo các bảng CSDL trong SQLite/Oracle. */
public final class DatabaseInit {
    private DatabaseInit() { }

    /** Tên bảng và câu lệnh tạo bảng; thứ tự theo khóa ngoại. */
    private static final String[][] DDL = {
        {"nguoi_dung", String.join("\n",
            "CREATE TABLE IF NOT EXISTS nguoi_dung (",
            "  ma_nguoi_dung  TEXT NOT NULL PRIMARY KEY,",
            "  ho_ten         TEXT NOT NULL,",
            "  email          TEXT NOT NULL UNIQUE,",
            "  mat_khau       TEXT NOT NULL,",
            "  so_dien_thoai  TEXT,",
            "  vai_tro        TEXT NOT NULL CHECK (vai_tro IN ('KHACH_HANG', 'QUAN_TRI')),",
            "  dia_chi        TEXT,",
            "  chuc_vu        TEXT",
            ")")},
        {"san_pham", String.join("\n",
            "CREATE TABLE IF NOT EXISTS san_pham (",
            "  ma_sp          TEXT NOT NULL PRIMARY KEY,",
            "  ten_sp         TEXT NOT NULL,",
            "  hang           TEXT NOT NULL,",
            "  gia_ban        REAL NOT NULL CHECK (gia_ban > 0),",
            "  so_luong_ton   INTEGER NOT NULL CHECK (so_luong_ton >= 0),",
            "  loai           TEXT NOT NULL CHECK (loai IN ('DIEN_THOAI', 'PHU_KIEN', 'KHAC')),",
            "  ram            INTEGER,",
            "  bo_nho         INTEGER,",
            "  mau_sac        TEXT,",
            "  loai_phu_kien  TEXT,",
            "  anh            TEXT",
            ")")},
        {"nha_cung_cap", String.join("\n",
            "CREATE TABLE IF NOT EXISTS nha_cung_cap (",
            "  ma_ncc         TEXT NOT NULL PRIMARY KEY,",
            "  ten_ncc        TEXT NOT NULL,",
            "  dia_chi        TEXT,",
            "  so_dien_thoai  TEXT",
            ")")},
        {"don_hang", String.join("\n",
            "CREATE TABLE IF NOT EXISTS don_hang (",
            "  ma_don_hang    TEXT NOT NULL PRIMARY KEY,",
            "  ma_khach_hang  TEXT NOT NULL,",
            "  ten_khach_hang TEXT NOT NULL,",
            "  ngay_dat       TEXT NOT NULL,",
            "  trang_thai     TEXT NOT NULL CHECK (trang_thai IN ('CHO_XAC_NHAN', 'DANG_GIAO', 'HOAN_THANH', 'DA_HUY')),",
            "  phuong_thuc_tt TEXT DEFAULT 'COD',",
            "  trang_thai_tt  TEXT DEFAULT 'CHUA_THANH_TOAN',",
            "  ma_giao_dich   TEXT,",
            "  FOREIGN KEY (ma_khach_hang) REFERENCES nguoi_dung (ma_nguoi_dung)",
            ")")},
        {"chi_tiet_don_hang", String.join("\n",
            "CREATE TABLE IF NOT EXISTS chi_tiet_don_hang (",
            "  id             INTEGER PRIMARY KEY AUTOINCREMENT,",
            "  ma_don_hang    TEXT NOT NULL,",
            "  ma_sp          TEXT NOT NULL,",
            "  so_luong       INTEGER NOT NULL CHECK (so_luong > 0),",
            "  don_gia        REAL NOT NULL,",
            "  FOREIGN KEY (ma_don_hang) REFERENCES don_hang (ma_don_hang) ON DELETE CASCADE,",
            "  FOREIGN KEY (ma_sp) REFERENCES san_pham (ma_sp)",
            ")")},
        {"phieu_nhap", String.join("\n",
            "CREATE TABLE IF NOT EXISTS phieu_nhap (",
            "  ma_phieu       TEXT NOT NULL PRIMARY KEY,",
            "  ma_ncc         TEXT NOT NULL,",
            "  ma_quan_tri    TEXT NOT NULL,",
            "  ngay_nhap      TEXT NOT NULL,",
            "  FOREIGN KEY (ma_ncc) REFERENCES nha_cung_cap (ma_ncc),",
            "  FOREIGN KEY (ma_quan_tri) REFERENCES nguoi_dung (ma_nguoi_dung)",
            ")")},
        {"chi_tiet_phieu_nhap", String.join("\n",
            "CREATE TABLE IF NOT EXISTS chi_tiet_phieu_nhap (",
            "  id             INTEGER PRIMARY KEY AUTOINCREMENT,",
            "  ma_phieu       TEXT NOT NULL,",
            "  ma_sp          TEXT NOT NULL,",
            "  so_luong_nhap  INTEGER NOT NULL CHECK (so_luong_nhap > 0),",
            "  gia_nhap       REAL NOT NULL CHECK (gia_nhap > 0),",
            "  FOREIGN KEY (ma_phieu) REFERENCES phieu_nhap (ma_phieu) ON DELETE CASCADE,",
            "  FOREIGN KEY (ma_sp) REFERENCES san_pham (ma_sp)",
            ")")},
    };

    /** Tạo các bảng còn thiếu. */
    public static void taoBang() {
        try (Connection c = DBConnection.layKetNoi(); Statement st = c.createStatement()) {
            for (String[] t : DDL) {
                st.executeUpdate(t[1]);
            }
        } catch (SQLException e) {
            throw new DataAccessException("Khong tao duoc bang: " + e.getMessage(), e);
        }
    }

    /** Xóa toàn bộ 7 bảng rồi tạo lại (dùng cho lệnh: java Main --reset-db). */
    public static void xoaVaTaoLai() {
        try (Connection c = DBConnection.layKetNoi(); Statement st = c.createStatement()) {
            try { st.execute("PRAGMA foreign_keys = OFF;"); } catch (Exception ignored) {}
            for (int i = DDL.length - 1; i >= 0; i--) {
                try {
                    st.executeUpdate("DROP TABLE IF EXISTS " + DDL[i][0]);
                } catch (SQLException e) {
                    // Dự phòng cho Oracle nếu URL là Oracle
                    try { st.executeUpdate("DROP TABLE " + DDL[i][0] + " CASCADE CONSTRAINTS"); } catch (Exception ignored) {}
                }
            }
            try { st.execute("PRAGMA foreign_keys = ON;"); } catch (Exception ignored) {}
        } catch (SQLException e) {
            throw new DataAccessException("Khong xoa duoc bang: " + e.getMessage(), e);
        }
        taoBang();
    }

    /** Cho biết trong 7 bảng của chương trình, bảng nào đã tồn tại. */
    public static String trangThaiBang() {
        StringBuilder sb = new StringBuilder();
        try (Connection c = DBConnection.layKetNoi()) {
            int co = 0;
            for (String[] t : DDL) {
                boolean ok = tonTai(c, t[0]);
                if (ok) co++;
                sb.append(String.format("  %-22s %s%n", t[0], ok ? "da co" : "chua co"));
            }
            sb.append("Tong: ").append(co).append('/').append(DDL.length).append(" bang");
        } catch (SQLException e) {
            throw new DataAccessException("Khong kiem tra duoc bang: " + e.getMessage(), e);
        }
        return sb.toString();
    }

    private static boolean tonTai(Connection c, String tenBang) throws SQLException {
        // Kiểm tra qua sqlite_master trước, nếu không được thì dùng DatabaseMetaData
        try (Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT 1 FROM sqlite_master WHERE type='table' AND LOWER(name)=LOWER('" + tenBang + "')")) {
            if (rs.next()) return true;
        } catch (SQLException ignored) {}

        try (ResultSet rs = c.getMetaData().getTables(null, null, tenBang.toUpperCase(), new String[] {"TABLE"})) {
            if (rs.next()) return true;
        } catch (SQLException ignored) {}

        try (ResultSet rs = c.getMetaData().getTables(null, null, tenBang.toLowerCase(), new String[] {"TABLE"})) {
            return rs.next();
        } catch (SQLException ignored) {}

        return false;
    }
}
