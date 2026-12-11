package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class SettingDao {

    public String getSetting(String key) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT gia_tri_json FROM cau_hinh WHERE ten_khoa = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, key);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString(1) : null;
            }
        }
    }

    public void setSetting(String key, String val) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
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
