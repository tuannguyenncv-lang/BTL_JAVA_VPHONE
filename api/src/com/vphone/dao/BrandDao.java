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
             ResultSet rs = st.executeQuery("SELECT * FROM thuong_hieu")) {
            while (rs.next()) {
                Map<String, Object> b = new HashMap<>();
                b.put("id", rs.getString("ma"));
                b.put("name", rs.getString("ten_thuong_hieu"));
                b.put("subtitle", rs.getString("mo_ta_ngan"));
                b.put("categoryKey", rs.getString("ma_danh_muc"));
                b.put("image", rs.getString("anh_dai_dien"));
                b.put("isVisible", rs.getInt("hien_thi") == 1);
                list.add(b);
            }
        }
        return list;
    }

    public void saveBrand(Map<String, Object> b) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = (String) b.get("id");
        String name = (String) b.get("name");
        String subtitle = (String) b.get("subtitle");
        String catKey = (String) b.get("categoryKey");
        String img = (String) b.get("image");
        int vis = Boolean.TRUE.equals(b.get("isVisible")) ? 1 : 0;

        try (PreparedStatement up = c.prepareStatement(
            "UPDATE thuong_hieu SET ten_thuong_hieu = ?, mo_ta_ngan = ?, ma_danh_muc = ?, anh_dai_dien = ?, hien_thi = ? WHERE ma = ?"
        )) {
            up.setString(1, name);
            up.setString(2, subtitle);
            up.setString(3, catKey);
            up.setString(4, img);
            up.setInt(5, vis);
            up.setString(6, id);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement(
            "INSERT INTO thuong_hieu (ma, ten_thuong_hieu, mo_ta_ngan, ma_danh_muc, anh_dai_dien, hien_thi) VALUES (?, ?, ?, ?, ?, ?)"
        )) {
            ins.setString(1, id);
            ins.setString(2, name);
            ins.setString(3, subtitle);
            ins.setString(4, catKey);
            ins.setString(5, img);
            ins.setInt(6, vis);
            ins.executeUpdate();
        }
    }

    public void deleteBrand(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM thuong_hieu WHERE ma = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.execute();
        }
    }

    public int countBrands() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM thuong_hieu");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}

