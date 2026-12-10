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
             ResultSet rs = st.executeQuery("SELECT * FROM appointments ORDER BY created_at DESC")) {
            while (rs.next()) {
                Map<String, Object> ap = new HashMap<>();
                ap.put("id", rs.getString("id"));
                ap.put("customerName", rs.getString("customer_name"));
                ap.put("customerPhone", rs.getString("customer_phone"));
                ap.put("showroom", rs.getString("showroom"));
                ap.put("productInterest", rs.getString("product_interest"));
                ap.put("date", rs.getString("appt_date"));
                ap.put("timeSlot", rs.getString("time_slot"));
                ap.put("note", rs.getString("note"));
                ap.put("status", rs.getString("status"));
                ap.put("createdAt", rs.getString("created_at"));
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
            "UPDATE appointments SET status = ?, customer_name = ?, customer_phone = ?, showroom = ?, product_interest = ?, appt_date = ?, time_slot = ?, note = ? WHERE id = ?"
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
            "INSERT INTO appointments (id, customer_name, customer_phone, showroom, product_interest, appt_date, time_slot, note, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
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
        String sql = "DELETE FROM appointments WHERE id = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.execute();
        }
    }

    public int countAppointments() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM appointments");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}

