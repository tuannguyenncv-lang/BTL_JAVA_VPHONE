package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class BrandDao {

    public List<Map<String, Object>> findAllBrands() throws SQLException {
        List<Map<String, Object>> list = new ArrayList<>();
        Connection c = DatabaseConfig.getConnection();
        try (Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT * FROM brands")) {
            while (rs.next()) {
                Map<String, Object> b = new HashMap<>();
                b.put("id", rs.getString("id"));
                b.put("name", rs.getString("name"));
                b.put("subtitle", rs.getString("subtitle"));
                b.put("categoryKey", rs.getString("category_key"));
                b.put("image", rs.getString("image"));
                b.put("isVisible", rs.getInt("is_visible") == 1);
                list.add(b);
            }
        }
        return list;
    }

    public void saveBrand(Map<String, Object> b) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            INSERT INTO brands (id, name, subtitle, category_key, image, is_visible)
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                subtitle = excluded.subtitle,
                category_key = excluded.category_key,
                image = excluded.image,
                is_visible = excluded.is_visible
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, (String) b.get("id"));
            ps.setString(2, (String) b.get("name"));
            ps.setString(3, (String) b.get("subtitle"));
            ps.setString(4, (String) b.get("categoryKey"));
            ps.setString(5, (String) b.get("image"));
            ps.setInt(6, Boolean.TRUE.equals(b.get("isVisible")) ? 1 : 0);
            ps.executeUpdate();
        }
    }

    public void deleteBrand(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM brands WHERE id = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.execute();
        }
    }

    public int countBrands() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM brands");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}

