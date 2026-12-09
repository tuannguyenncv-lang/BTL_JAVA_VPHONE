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
