package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

public class SettingDao {

    public String getSetting(String key) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT value_json FROM site_settings WHERE key_name = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, key);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getString(1) : null;
            }
        }
    }

    public void setSetting(String key, String val) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "INSERT INTO site_settings (key_name, value_json) VALUES (?, ?) ON CONFLICT(key_name) DO UPDATE SET value_json = excluded.value_json";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, key);
            ps.setString(2, val);
            ps.executeUpdate();
        }
    }
}
