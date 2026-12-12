package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import com.vphone.util.JsonUtils;
import com.vphone.util.StringUtils;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class OrderDao {

    private Map<String, Object> mapOrderRow(ResultSet rs) throws SQLException {
        Map<String, Object> o = new HashMap<>();
        o.put("id", rs.getString("ma"));
        o.put("orderCode", rs.getString("ma_don_hang"));
        o.put("customerId", rs.getString("ma_khach_hang"));
        o.put("customerName", rs.getString("ten_khach_hang"));
        o.put("customerPhone", rs.getString("so_dien_thoai"));
        o.put("customerAddress", rs.getString("dia_chi"));
        o.put("paymentMethod", rs.getString("phuong_thuc_tt"));
        o.put("shippingMethod", rs.getString("phuong_thuc_gh") != null ? rs.getString("phuong_thuc_gh") : "Giao hỏa tốc 2H");
        o.put("paymentStatus", rs.getString("trang_thai_tt") != null ? rs.getString("trang_thai_tt") : "UNPAID");
        o.put("paymentRef", rs.getString("ma_giao_dich"));
        o.put("paidAt", rs.getString("ngay_thanh_toan"));
        o.put("note", rs.getString("ghi_chu"));
        o.put("items", JsonUtils.fromJson(rs.getString("danh_sach_sp_json"), List.class));
        o.put("subtotal", rs.getLong("tam_tinh"));
        o.put("shippingFee", rs.getLong("phi_van_chuyen"));
        o.put("totalAmount", rs.getLong("tong_tien"));
        o.put("status", rs.getString("trang_thai"));
        o.put("createdAt", rs.getString("ngay_tao"));
        return o;
    }

    public List<Map<String, Object>> findOrders(String q, String status, String sortBy, String sortDir) throws SQLException {
        String col = "totalAmount".equalsIgnoreCase(sortBy) ? "tong_tien" : "ngay_tao";
        String dir = "asc".equalsIgnoreCase(sortDir) ? "ASC" : "DESC";

        StringBuilder sql = new StringBuilder("SELECT * FROM don_hang WHERE 1=1 ");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isEmpty() && !status.equals("all")) {
            sql.append("AND trang_thai = ? ");
            params.add(status);
        }
        sql.append("ORDER BY ").append(col).append(" ").append(dir);

        List<Map<String, Object>> list = new ArrayList<>();
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) ps.setObject(i + 1, params.get(i));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (q != null && !q.trim().isEmpty()) {
                        String normQ = StringUtils.normalizeVn(q);
                        String normTarget = StringUtils.normalizeVn(rs.getString("ma_don_hang") + " " + rs.getString("ten_khach_hang") + " " + rs.getString("so_dien_thoai"));
                        if (!normTarget.contains(normQ)) continue;
                    }
                    list.add(mapOrderRow(rs));
                }
            }
        }
        return list;
    }

    public List<Map<String, Object>> findByCustomer(String customerId, String phone) throws SQLException {
        String cleanPhone = phone != null ? phone.replaceAll("[^0-9]", "") : "";
        boolean hasPhone = !cleanPhone.isEmpty();
        String sql = hasPhone
            ? """
                SELECT * FROM don_hang
                WHERE ma_khach_hang = ?
                   OR REPLACE(REPLACE(REPLACE(so_dien_thoai, ' ', ''), '.', ''), '-', '') = ?
                ORDER BY ngay_tao DESC
            """
            : """
                SELECT * FROM don_hang
                WHERE ma_khach_hang = ?
                ORDER BY ngay_tao DESC
            """;
        List<Map<String, Object>> list = new ArrayList<>();
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, customerId);
            if (hasPhone) {
                ps.setString(2, cleanPhone);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapOrderRow(rs));
                }
            }
        }
        return list;
    }

    public Map<String, Object> findById(String id) throws SQLException {
        if (id == null || id.isBlank()) return null;
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT * FROM don_hang WHERE ma = ?" + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id.trim());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapOrderRow(rs);
                }
            }
        }
        return null;
    }

    public Map<String, Object> findByOrderCode(String orderCode) throws SQLException {
        if (orderCode == null || orderCode.isBlank()) return null;
        String cleanInput = orderCode.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT * FROM don_hang WHERE UPPER(REPLACE(ma_don_hang, '-', '')) = ? OR UPPER(ma_don_hang) = ? ORDER BY ngay_tao DESC" + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, cleanInput);
            ps.setString(2, orderCode.trim().toUpperCase());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapOrderRow(rs);
                }
            }
        }
        return null;
    }

    public void saveOrder(Map<String, Object> o) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = (String) o.get("id");
        String orderCode = (String) o.get("orderCode");
        String customerId = (String) o.get("customerId");
        String customerName = (String) o.get("customerName");
        String customerPhone = (String) o.get("customerPhone");
        String customerAddress = (String) o.get("customerAddress");
        String paymentMethod = (String) o.get("paymentMethod");
        String shippingMethod = (String) o.getOrDefault("shippingMethod", "Giao hỏa tốc 2H");
        String paymentStatus = (String) o.getOrDefault("paymentStatus", "UNPAID");
        String paymentRef = (String) o.get("paymentRef");
        String paidAt = (String) o.get("paidAt");
        String note = (String) o.get("note");
        String itemsJson = JsonUtils.toJson(o.get("items"));
        long subtotal = ((Number) o.getOrDefault("subtotal", 0L)).longValue();
        long shippingFee = ((Number) o.getOrDefault("shippingFee", 0L)).longValue();
        long totalAmount = ((Number) o.getOrDefault("totalAmount", 0L)).longValue();
        String status = (String) o.getOrDefault("status", "Chờ xác nhận");
        String createdAt = o.containsKey("createdAt") && o.get("createdAt") != null ? (String) o.get("createdAt") : Instant.now().toString();

        try (PreparedStatement up = c.prepareStatement(
            "UPDATE don_hang SET trang_thai = ?, ma_khach_hang = COALESCE(?, ma_khach_hang), ten_khach_hang = ?, so_dien_thoai = ?, dia_chi = ?, phuong_thuc_gh = COALESCE(?, phuong_thuc_gh), trang_thai_tt = COALESCE(?, trang_thai_tt), ma_giao_dich = COALESCE(?, ma_giao_dich), ngay_thanh_toan = COALESCE(?, ngay_thanh_toan), ghi_chu = ? WHERE ma = ?"
        )) {
            up.setString(1, status);
            up.setString(2, customerId);
            up.setString(3, customerName);
            up.setString(4, customerPhone);
            up.setString(5, customerAddress);
            up.setString(6, shippingMethod);
            up.setString(7, paymentStatus);
            up.setString(8, paymentRef);
            up.setString(9, paidAt);
            up.setString(10, note);
            up.setString(11, id);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement(
            "INSERT INTO don_hang (ma, ma_don_hang, ma_khach_hang, ten_khach_hang, so_dien_thoai, dia_chi, phuong_thuc_tt, phuong_thuc_gh, trang_thai_tt, ma_giao_dich, ngay_thanh_toan, ghi_chu, danh_sach_sp_json, tam_tinh, phi_van_chuyen, tong_tien, trang_thai, ngay_tao) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )) {
            ins.setString(1, id);
            ins.setString(2, orderCode);
            ins.setString(3, customerId);
            ins.setString(4, customerName);
            ins.setString(5, customerPhone);
            ins.setString(6, customerAddress);
            ins.setString(7, paymentMethod);
            ins.setString(8, shippingMethod);
            ins.setString(9, paymentStatus);
            ins.setString(10, paymentRef);
            ins.setString(11, paidAt);
            ins.setString(12, note);
            ins.setString(13, itemsJson);
            ins.setLong(14, subtotal);
            ins.setLong(15, shippingFee);
            ins.setLong(16, totalAmount);
            ins.setString(17, status);
            ins.setString(18, createdAt);
            ins.executeUpdate();
        }
    }

    public boolean markOrderPaid(String orderId, String paymentRef, String paidAt) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            UPDATE don_hang
            SET trang_thai_tt = 'PAID',
                ma_giao_dich = ?,
                ngay_thanh_toan = ?,
                trang_thai = CASE WHEN trang_thai = 'Chờ xác nhận' THEN 'Đã xác nhận' ELSE trang_thai END
            WHERE ma = ?
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, paymentRef);
            ps.setString(2, paidAt);
            ps.setString(3, orderId);
            return ps.executeUpdate() > 0;
        }
    }

    public void deleteOrder(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM don_hang WHERE ma = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.executeUpdate();
        }
    }

    public Map<String, Object> getOrderStats() throws SQLException {
        Map<String, Object> stats = new HashMap<>();
        Connection c = DatabaseConfig.getConnection();
        String sql = """
            SELECT
                COUNT(*) AS orderCount,
                COALESCE(SUM(CASE WHEN trang_thai = 'Hoàn tất' AND trang_thai_tt = 'PAID' THEN tong_tien ELSE 0 END), 0) AS totalRevenue,
                COALESCE(SUM(CASE WHEN trang_thai = 'Chờ xác nhận' THEN 1 ELSE 0 END), 0) AS pendingOrderCount
            FROM don_hang
        """;
        try (PreparedStatement ps = c.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                stats.put("orderCount", rs.getInt("orderCount"));
                stats.put("totalRevenue", rs.getLong("totalRevenue"));
                stats.put("pendingOrderCount", rs.getInt("pendingOrderCount"));
            }
        }
        return stats;
    }
}
