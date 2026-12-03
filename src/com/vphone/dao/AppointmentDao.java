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
        String sql = """
            INSERT INTO appointments (
                id, customer_name, customer_phone, showroom, product_interest,
                appt_date, time_slot, note, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                status = excluded.status,
                customer_name = excluded.customer_name,
                customer_phone = excluded.customer_phone,
                showroom = excluded.showroom,
                product_interest = excluded.product_interest,
                appt_date = excluded.appt_date,
                time_slot = excluded.time_slot,
                note = excluded.note
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, (String) ap.get("id"));
            ps.setString(2, (String) ap.get("customerName"));
            ps.setString(3, (String) ap.get("customerPhone"));
            ps.setString(4, (String) ap.get("showroom"));
            ps.setString(5, (String) ap.get("productInterest"));
            ps.setString(6, (String) ap.get("date"));
            ps.setString(7, (String) ap.get("timeSlot"));
            ps.setString(8, (String) ap.get("note"));
            ps.setString(9, (String) ap.getOrDefault("status", "Chờ xác nhận"));
            ps.setString(10, ap.containsKey("createdAt") && ap.get("createdAt") != null ? (String) ap.get("createdAt") : Instant.now().toString());
            ps.executeUpdate();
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

