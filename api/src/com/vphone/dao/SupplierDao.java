package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import com.vphone.util.StringUtils;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class SupplierDao {

    private Map<String, Object> mapRow(ResultSet rs, Map<String, long[]> importAgg) throws SQLException {
        Map<String, Object> s = new HashMap<>();
        String id = rs.getString("ma");
        long[] agg = importAgg.getOrDefault(id, new long[] {0L, 0L});

        s.put("id", id);
        s.put("code", rs.getString("ma_ncc"));
        s.put("name", rs.getString("ten_ncc"));
        s.put("contactPerson", rs.getString("nguoi_lien_he") != null ? rs.getString("nguoi_lien_he") : "");
        s.put("phone", rs.getString("so_dien_thoai") != null ? rs.getString("so_dien_thoai") : "");
        s.put("email", rs.getString("email") != null ? rs.getString("email") : "");
        s.put("address", rs.getString("dia_chi") != null ? rs.getString("dia_chi") : "");
        s.put("taxCode", rs.getString("ma_so_thue") != null ? rs.getString("ma_so_thue") : "");
        s.put("bankAccount", rs.getString("tai_khoan_nh") != null ? rs.getString("tai_khoan_nh") : "");
        s.put("note", rs.getString("ghi_chu") != null ? rs.getString("ghi_chu") : "");
        s.put("status", rs.getString("trang_thai") != null ? rs.getString("trang_thai") : "Đang hợp tác");
        s.put("createdAt", rs.getString("ngay_tao"));
        s.put("importCount", agg[0]);
        s.put("totalImportedAmount", agg[1]);
        return s;
    }

    private Map<String, long[]> loadImportAggregates(Connection c) throws SQLException {
        Map<String, long[]> map = new HashMap<>();
        String sql = """
            SELECT ma_nha_cung_cap, COUNT(*) AS cnt, COALESCE(SUM(tong_tien), 0) AS total_amt
            FROM phieu_nhap
            WHERE trang_thai != 'Đã hủy'
            GROUP BY ma_nha_cung_cap
        """;
        try (PreparedStatement ps = c.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                map.put(rs.getString("ma_nha_cung_cap"), new long[] {
                    rs.getLong("cnt"),
                    rs.getLong("total_amt")
                });
            }
        }
        return map;
    }

    public List<Map<String, Object>> findSuppliers(String q, String status, String sortBy, String sortDir) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        Map<String, long[]> importAgg = loadImportAggregates(c);

        StringBuilder sql = new StringBuilder("SELECT * FROM nha_cung_cap WHERE 1=1 ");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status)) {
            sql.append("AND trang_thai = ? ");
            params.add(status);
        }

        Map<String, String> colMap = Map.of(
            "code", "ma_ncc",
            "name", "ten_ncc",
            "status", "trang_thai",
            "createdAt", "ngay_tao"
        );
        String col = colMap.getOrDefault(sortBy != null ? sortBy : "createdAt", "ngay_tao");
        String dir = "asc".equalsIgnoreCase(sortDir) ? "ASC" : "DESC";
        sql.append("ORDER BY ").append(col).append(" ").append(dir);

        List<Map<String, Object>> list = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (q != null && !q.trim().isEmpty()) {
                        String normQ = StringUtils.normalizeVn(q);
                        String target = StringUtils.normalizeVn(
                            rs.getString("ma_ncc") + " " +
                            rs.getString("ten_ncc") + " " +
                            rs.getString("nguoi_lien_he") + " " +
                            rs.getString("so_dien_thoai") + " " +
                            rs.getString("ma_so_thue")
                        );
                        if (!target.contains(normQ)) continue;
                    }
                    list.add(mapRow(rs, importAgg));
                }
            }
        }
        return list;
    }

    public Map<String, Object> findById(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        Map<String, long[]> importAgg = loadImportAggregates(c);
        try (PreparedStatement ps = c.prepareStatement("SELECT * FROM nha_cung_cap WHERE ma = ?")) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return mapRow(rs, importAgg);
            }
        }
        return null;
    }

    public void saveSupplier(Map<String, Object> s) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = (String) s.get("id");
        String code = (String) s.get("code");
        String name = (String) s.get("name");
        String contact = (String) s.getOrDefault("contactPerson", "");
        String phone = (String) s.getOrDefault("phone", "");
        String email = (String) s.getOrDefault("email", "");
        String address = (String) s.getOrDefault("address", "");
        String tax = (String) s.getOrDefault("taxCode", "");
        String bank = (String) s.getOrDefault("bankAccount", "");
        String note = (String) s.getOrDefault("note", "");
        String status = (String) s.getOrDefault("status", "Đang hợp tác");
        String createdAt = s.get("createdAt") != null ? (String) s.get("createdAt") : Instant.now().toString();

        try (PreparedStatement up = c.prepareStatement(
            "UPDATE nha_cung_cap SET ma_ncc = ?, ten_ncc = ?, nguoi_lien_he = ?, so_dien_thoai = ?, email = ?, dia_chi = ?, ma_so_thue = ?, tai_khoan_nh = ?, ghi_chu = ?, trang_thai = ? WHERE ma = ?"
        )) {
            up.setString(1, code);
            up.setString(2, name);
            up.setString(3, contact);
            up.setString(4, phone);
            up.setString(5, email);
            up.setString(6, address);
            up.setString(7, tax);
            up.setString(8, bank);
            up.setString(9, note);
            up.setString(10, status);
            up.setString(11, id);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement(
            "INSERT INTO nha_cung_cap (ma, ma_ncc, ten_ncc, nguoi_lien_he, so_dien_thoai, email, dia_chi, ma_so_thue, tai_khoan_nh, ghi_chu, trang_thai, ngay_tao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )) {
            ins.setString(1, id);
            ins.setString(2, code);
            ins.setString(3, name);
            ins.setString(4, contact);
            ins.setString(5, phone);
            ins.setString(6, email);
            ins.setString(7, address);
            ins.setString(8, tax);
            ins.setString(9, bank);
            ins.setString(10, note);
            ins.setString(11, status);
            ins.setString(12, createdAt);
            ins.executeUpdate();
        }
    }

    public void deleteSupplier(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("DELETE FROM nha_cung_cap WHERE ma = ?")) {
            ps.setString(1, id);
            ps.executeUpdate();
        }
    }

    public int countSuppliers() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM nha_cung_cap");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}

