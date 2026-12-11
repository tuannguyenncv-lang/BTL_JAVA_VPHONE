package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class SessionDao {

    public void saveSession(String token, String username, long expiresAt) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement up = c.prepareStatement("UPDATE phien_quan_tri SET het_han_luc = ? WHERE ma_phien = ?")) {
            up.setLong(1, expiresAt);
            up.setString(2, token);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement("INSERT INTO phien_quan_tri (ma_phien, ten_dang_nhap, het_han_luc) VALUES (?, ?, ?)")) {
            ins.setString(1, token);
            ins.setString(2, username);
            ins.setLong(3, expiresAt);
            ins.executeUpdate();
        }
    }

    public String getSessionUser(String token) throws SQLException {
        if (token == null) return null;
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT ten_dang_nhap, het_han_luc FROM phien_quan_tri WHERE ma_phien = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, token);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    long exp = rs.getLong("het_han_luc");
                    if (System.currentTimeMillis() < exp) {
                        return rs.getString("ten_dang_nhap");
                    }
                }
            }
        }
        return null;
    }

    public void deleteSession(String token) throws SQLException {
        if (token == null) return;
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM phien_quan_tri WHERE ma_phien = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, token);
            ps.executeUpdate();
        }
    }
}

