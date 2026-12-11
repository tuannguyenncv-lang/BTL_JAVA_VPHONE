package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class CustomerDao {

    private Map<String, Object> mapCustomerRow(ResultSet rs, boolean includePasswordHash) throws SQLException {
        Map<String, Object> c = new HashMap<>();
        c.put("id", rs.getString("ma"));
        c.put("fullName", rs.getString("ho_ten"));
        c.put("phone", rs.getString("so_dien_thoai"));
        c.put("email", rs.getString("email"));
        c.put("address", rs.getString("dia_chi"));
        String role = null;
        try {
            role = rs.getString("vai_tro");
        } catch (SQLException ignored) {}
        c.put("role", role != null && !role.isBlank() ? role.trim().toUpperCase() : "KHACH_HANG");
        c.put("createdAt", rs.getString("ngay_tao"));
        c.put("updatedAt", rs.getString("ngay_cap_nhat"));
        if (includePasswordHash) {
            c.put("passwordHash", rs.getString("mat_khau_bam"));
        }
        return c;
    }

    public Map<String, Object> findById(String id) throws SQLException {
        if (id == null || id.isBlank()) return null;
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT * FROM khach_hang WHERE ma = ?" + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return mapCustomerRow(rs, false);
            }
        }
        return null;
    }

    public Map<String, Object> findByIdentifierWithHash(String identifier) throws SQLException {
        if (identifier == null || identifier.isBlank()) return null;
        String trimmed = identifier.trim();
        String digits = trimmed.replaceAll("[^0-9]", "");
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            SELECT * FROM khach_hang
            WHERE LOWER(COALESCE(email, '')) = LOWER(?)
               OR so_dien_thoai = ?
               OR (? IS NOT NULL AND REPLACE(REPLACE(REPLACE(so_dien_thoai, ' ', ''), '.', ''), '-', '') = ?)
        """ + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, trimmed);
            ps.setString(2, trimmed);
            if (digits.isEmpty()) {
                ps.setNull(3, java.sql.Types.VARCHAR);
                ps.setNull(4, java.sql.Types.VARCHAR);
            } else {
                ps.setString(3, digits);
                ps.setString(4, digits);
            }
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return mapCustomerRow(rs, true);
            }
        }
        return null;
    }

    public boolean existsPhone(String phone, String excludeId) throws SQLException {
        String digits = phone != null ? phone.replaceAll("[^0-9]", "") : "";
        if (digits.isEmpty()) return false;
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            SELECT 1 FROM khach_hang
            WHERE REPLACE(REPLACE(REPLACE(so_dien_thoai, ' ', ''), '.', ''), '-', '') = ?
              AND (? IS NULL OR ma != ?)
        """ + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, digits);
            ps.setString(2, excludeId);
            ps.setString(3, excludeId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public boolean existsEmail(String email, String excludeId) throws SQLException {
        if (email == null || email.isBlank()) return false;
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            SELECT 1 FROM khach_hang
            WHERE LOWER(COALESCE(email, '')) = LOWER(?)
              AND (? IS NULL OR ma != ?)
        """ + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, email.trim());
            ps.setString(2, excludeId);
            ps.setString(3, excludeId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    public Map<String, Object> insert(String id, String fullName, String phone, String email, String passwordHash, String address) throws SQLException {
        return insert(id, fullName, phone, email, passwordHash, address, "KHACH_HANG");
    }

    public Map<String, Object> insert(String id, String fullName, String phone, String email, String passwordHash, String address, String role) throws SQLException {
        String now = Instant.now().toString();
        String safeRole = "QUAN_TRI".equalsIgnoreCase(role) ? "QUAN_TRI" : "KHACH_HANG";
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            INSERT INTO khach_hang (ma, ho_ten, so_dien_thoai, email, mat_khau_bam, dia_chi, vai_tro, ngay_tao, ngay_cap_nhat)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.setString(2, fullName);
            ps.setString(3, phone);
            ps.setString(4, email);
            ps.setString(5, passwordHash);
            ps.setString(6, address);
            ps.setString(7, safeRole);
            ps.setString(8, now);
            ps.setString(9, now);
            ps.executeUpdate();
        }
        return findById(id);
    }

    public Map<String, Object> updateProfile(String id, String fullName, String phone, String email, String address) throws SQLException {
        String now = Instant.now().toString();
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            UPDATE khach_hang
            SET ho_ten = ?, so_dien_thoai = ?, email = ?, dia_chi = ?, ngay_cap_nhat = ?
            WHERE ma = ?
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, fullName);
            ps.setString(2, phone);
            ps.setString(3, email);
            ps.setString(4, address);
            ps.setString(5, now);
            ps.setString(6, id);
            ps.executeUpdate();
        }
        return findById(id);
    }

    public List<Map<String, Object>> listAll(String search) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String kw = search == null ? "" : search.trim().toLowerCase();
        String sql = """
            SELECT c.*, (SELECT COUNT(*) FROM don_hang o WHERE o.ma_khach_hang = c.ma OR o.so_dien_thoai = c.so_dien_thoai) AS order_count
            FROM khach_hang c
            WHERE (? IS NULL OR LOWER(c.ho_ten) LIKE ? OR LOWER(c.so_dien_thoai) LIKE ? OR LOWER(COALESCE(c.email, '')) LIKE ?)
            ORDER BY c.ngay_tao DESC
        """;
        List<Map<String, Object>> list = new java.util.ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            String like = "%" + kw + "%";
            if (kw.isEmpty()) ps.setNull(1, java.sql.Types.VARCHAR);
            else ps.setString(1, kw);
            ps.setString(2, like);
            ps.setString(3, like);
            ps.setString(4, like);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = mapCustomerRow(rs, false);
                    row.put("orderCount", rs.getInt("order_count"));
                    list.add(row);
                }
            }
        }
        return list;
    }

    public Map<String, Object> updateByAdmin(String id, String fullName, String phone, String email, String address, String passwordHash, String role) throws SQLException {
        String now = Instant.now().toString();
        String safeRole = "QUAN_TRI".equalsIgnoreCase(role) ? "QUAN_TRI" : "KHACH_HANG";
        Connection c = DatabaseConfig.getConnection();
        if (passwordHash != null && !passwordHash.isBlank()) {
            String sql = """
                UPDATE khach_hang
                SET ho_ten = ?, so_dien_thoai = ?, email = ?, dia_chi = ?, mat_khau_bam = ?, vai_tro = ?, ngay_cap_nhat = ?
                WHERE ma = ?
            """;
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                ps.setString(1, fullName);
                ps.setString(2, phone);
                ps.setString(3, email);
                ps.setString(4, address);
                ps.setString(5, passwordHash);
                ps.setString(6, safeRole);
                ps.setString(7, now);
                ps.setString(8, id);
                ps.executeUpdate();
            }
        } else {
            String sql = """
                UPDATE khach_hang
                SET ho_ten = ?, so_dien_thoai = ?, email = ?, dia_chi = ?, vai_tro = ?, ngay_cap_nhat = ?
                WHERE ma = ?
            """;
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                ps.setString(1, fullName);
                ps.setString(2, phone);
                ps.setString(3, email);
                ps.setString(4, address);
                ps.setString(5, safeRole);
                ps.setString(6, now);
                ps.setString(7, id);
                ps.executeUpdate();
            }
        }
        return findById(id);
    }

    public boolean deleteById(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps1 = c.prepareStatement("DELETE FROM phien_khach_hang WHERE ma_khach_hang = ?")) {
            ps1.setString(1, id);
            ps1.executeUpdate();
        }
        try (PreparedStatement ps2 = c.prepareStatement("DELETE FROM khach_hang WHERE ma = ?")) {
            ps2.setString(1, id);
            return ps2.executeUpdate() > 0;
        }
    }

    public void updatePassword(String id, String passwordHash) throws SQLException {
        String now = Instant.now().toString();
        Connection c = DatabaseConfig.getConnection();
        String sql = "UPDATE khach_hang SET mat_khau_bam = ?, ngay_cap_nhat = ? WHERE ma = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, passwordHash);
            ps.setString(2, now);
            ps.setString(3, id);
            ps.executeUpdate();
        }
    }

    public void saveSession(String token, String customerId, long expiresAt) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement up = c.prepareStatement("UPDATE phien_khach_hang SET het_han_luc = ? WHERE ma_phien = ?")) {
            up.setLong(1, expiresAt);
            up.setString(2, token);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement("INSERT INTO phien_khach_hang (ma_phien, ma_khach_hang, het_han_luc) VALUES (?, ?, ?)")) {
            ins.setString(1, token);
            ins.setString(2, customerId);
            ins.setLong(3, expiresAt);
            ins.executeUpdate();
        }
    }

    public String findCustomerIdBySession(String token) throws SQLException {
        if (token == null || token.isBlank()) return null;
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT ma_khach_hang, het_han_luc FROM phien_khach_hang WHERE ma_phien = ?" + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, token);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    if (System.currentTimeMillis() < rs.getLong("het_han_luc")) {
                        return rs.getString("ma_khach_hang");
                    }
                }
            }
        }
        return null;
    }

    public void deleteSession(String token) throws SQLException {
        if (token == null || token.isBlank()) return;
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM phien_khach_hang WHERE ma_phien = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, token);
            ps.executeUpdate();
        }
    }
}

