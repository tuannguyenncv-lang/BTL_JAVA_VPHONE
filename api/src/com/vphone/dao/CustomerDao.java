package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;

public class CustomerDao {

    private Map<String, Object> mapCustomerRow(ResultSet rs, boolean includePasswordHash) throws SQLException {
        Map<String, Object> c = new HashMap<>();
        c.put("id", rs.getString("id"));
        c.put("fullName", rs.getString("full_name"));
        c.put("phone", rs.getString("phone"));
        c.put("email", rs.getString("email"));
        c.put("address", rs.getString("address"));
        c.put("createdAt", rs.getString("created_at"));
        c.put("updatedAt", rs.getString("updated_at"));
        if (includePasswordHash) {
            c.put("passwordHash", rs.getString("password_hash"));
        }
        return c;
    }

    public Map<String, Object> findById(String id) throws SQLException {
        if (id == null || id.isBlank()) return null;
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT * FROM customers WHERE id = ? LIMIT 1";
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
            SELECT * FROM customers
            WHERE LOWER(COALESCE(email, '')) = LOWER(?)
               OR phone = ?
               OR (? != '' AND REPLACE(REPLACE(REPLACE(phone, ' ', ''), '.', ''), '-', '') = ?)
            LIMIT 1
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, trimmed);
            ps.setString(2, trimmed);
            ps.setString(3, digits);
            ps.setString(4, digits);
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
            SELECT 1 FROM customers
            WHERE REPLACE(REPLACE(REPLACE(phone, ' ', ''), '.', ''), '-', '') = ?
              AND (? IS NULL OR id != ?)
            LIMIT 1
        """;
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
            SELECT 1 FROM customers
            WHERE LOWER(COALESCE(email, '')) = LOWER(?)
              AND (? IS NULL OR id != ?)
            LIMIT 1
        """;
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
        String now = Instant.now().toString();
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            INSERT INTO customers (id, full_name, phone, email, password_hash, address, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.setString(2, fullName);
            ps.setString(3, phone);
            ps.setString(4, email);
            ps.setString(5, passwordHash);
            ps.setString(6, address);
            ps.setString(7, now);
            ps.setString(8, now);
            ps.executeUpdate();
        }
        return findById(id);
    }

    public Map<String, Object> updateProfile(String id, String fullName, String phone, String email, String address) throws SQLException {
        String now = Instant.now().toString();
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            UPDATE customers
            SET full_name = ?, phone = ?, email = ?, address = ?, updated_at = ?
            WHERE id = ?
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

    public void saveSession(String token, String customerId, long expiresAt) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "INSERT INTO customer_sessions (token, customer_id, expires_at) VALUES (?, ?, ?) ON CONFLICT(token) DO UPDATE SET expires_at = excluded.expires_at";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, token);
            ps.setString(2, customerId);
            ps.setLong(3, expiresAt);
            ps.executeUpdate();
        }
    }

    public String findCustomerIdBySession(String token) throws SQLException {
        if (token == null || token.isBlank()) return null;
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT customer_id, expires_at FROM customer_sessions WHERE token = ? LIMIT 1";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, token);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    if (System.currentTimeMillis() < rs.getLong("expires_at")) {
                        return rs.getString("customer_id");
                    }
                }
            }
        }
        return null;
    }

    public void deleteSession(String token) throws SQLException {
        if (token == null || token.isBlank()) return;
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM customer_sessions WHERE token = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, token);
            ps.executeUpdate();
        }
    }
}

