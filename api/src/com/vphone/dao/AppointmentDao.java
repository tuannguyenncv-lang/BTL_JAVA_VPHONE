package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class AppointmentDao {

    public List<Map<String, Object>> findAllAppointments() throws SQLException {
        List<Map<String, Object>> list = new ArrayList<>();
        Connection c = DatabaseConfig.getConnection();
        try (Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT * FROM lich_hen ORDER BY ngay_tao DESC")) {
            while (rs.next()) {
                Map<String, Object> ap = new HashMap<>();
                ap.put("id", rs.getString("ma"));
                ap.put("customerName", rs.getString("ten_khach_hang"));
                ap.put("customerPhone", rs.getString("so_dien_thoai"));
                ap.put("showroom", rs.getString("cua_hang"));
                ap.put("productInterest", rs.getString("san_pham_quan_tam"));
                ap.put("date", rs.getString("ngay_hen"));
                ap.put("timeSlot", rs.getString("khung_gio"));
                ap.put("note", rs.getString("ghi_chu"));
                ap.put("status", rs.getString("trang_thai"));
                ap.put("createdAt", rs.getString("ngay_tao"));
                list.add(ap);
            }
        }
        return list;
    }

    public void saveAppointment(Map<String, Object> ap) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = (String) ap.get("id");
        String cname = (String) ap.get("customerName");
        String cphone = (String) ap.get("customerPhone");
        String showroom = (String) ap.get("showroom");
        String interest = (String) ap.get("productInterest");
        String dt = (String) ap.get("date");
        String slot = (String) ap.get("timeSlot");
        String note = (String) ap.get("note");
        String status = (String) ap.getOrDefault("status", "Chờ xác nhận");
        String createdAt = ap.containsKey("createdAt") && ap.get("createdAt") != null ? (String) ap.get("createdAt") : Instant.now().toString();

        try (PreparedStatement up = c.prepareStatement(
            "UPDATE lich_hen SET trang_thai = ?, ten_khach_hang = ?, so_dien_thoai = ?, cua_hang = ?, san_pham_quan_tam = ?, ngay_hen = ?, khung_gio = ?, ghi_chu = ? WHERE ma = ?"
        )) {
            up.setString(1, status);
            up.setString(2, cname);
            up.setString(3, cphone);
            up.setString(4, showroom);
            up.setString(5, interest);
            up.setString(6, dt);
            up.setString(7, slot);
            up.setString(8, note);
            up.setString(9, id);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement(
            "INSERT INTO lich_hen (ma, ten_khach_hang, so_dien_thoai, cua_hang, san_pham_quan_tam, ngay_hen, khung_gio, ghi_chu, trang_thai, ngay_tao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )) {
            ins.setString(1, id);
            ins.setString(2, cname);
            ins.setString(3, cphone);
            ins.setString(4, showroom);
            ins.setString(5, interest);
            ins.setString(6, dt);
            ins.setString(7, slot);
            ins.setString(8, note);
            ins.setString(9, status);
            ins.setString(10, createdAt);
            ins.executeUpdate();
        }
    }

    public void deleteAppointment(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM lich_hen WHERE ma = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.execute();
        }
    }

    public int countAppointments() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM lich_hen");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}

