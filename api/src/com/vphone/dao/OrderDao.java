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
        o.put("id", rs.getString("id"));
        o.put("orderCode", rs.getString("order_code"));
        o.put("customerId", rs.getString("customer_id"));
        o.put("customerName", rs.getString("customer_name"));
        o.put("customerPhone", rs.getString("customer_phone"));
        o.put("customerAddress", rs.getString("customer_address"));
        o.put("paymentMethod", rs.getString("payment_method"));
        o.put("shippingMethod", rs.getString("shipping_method") != null ? rs.getString("shipping_method") : "Giao hỏa tốc 2H");
        o.put("paymentStatus", rs.getString("payment_status") != null ? rs.getString("payment_status") : "UNPAID");
        o.put("paymentRef", rs.getString("payment_ref"));
        o.put("paidAt", rs.getString("paid_at"));
        o.put("note", rs.getString("note"));
        o.put("items", JsonUtils.fromJson(rs.getString("items_json"), List.class));
        o.put("subtotal", rs.getLong("subtotal"));
        o.put("shippingFee", rs.getLong("shipping_fee"));
        o.put("totalAmount", rs.getLong("total_amount"));
        o.put("status", rs.getString("status"));
        o.put("createdAt", rs.getString("created_at"));
        return o;
    }

    public List<Map<String, Object>> findOrders(String q, String status, String sortBy, String sortDir) throws SQLException {
        String col = "totalAmount".equalsIgnoreCase(sortBy) ? "total_amount" : "created_at";
        String dir = "asc".equalsIgnoreCase(sortDir) ? "ASC" : "DESC";

        StringBuilder sql = new StringBuilder("SELECT * FROM orders WHERE 1=1 ");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isEmpty() && !status.equals("all")) {
            sql.append("AND status = ? ");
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
                        String normTarget = StringUtils.normalizeVn(rs.getString("order_code") + " " + rs.getString("customer_name") + " " + rs.getString("customer_phone"));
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
                SELECT * FROM orders
                WHERE customer_id = ?
                   OR REPLACE(REPLACE(REPLACE(customer_phone, ' ', ''), '.', ''), '-', '') = ?
                ORDER BY created_at DESC
            """
            : """
                SELECT * FROM orders
                WHERE customer_id = ?
                ORDER BY created_at DESC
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
        String sql = "SELECT * FROM orders WHERE id = ?" + DatabaseConfig.limitClause(1);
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
        String sql = "SELECT * FROM orders WHERE UPPER(REPLACE(order_code, '-', '')) = ? OR UPPER(order_code) = ?" + DatabaseConfig.limitClause(1);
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
            "UPDATE orders SET status = ?, customer_id = COALESCE(?, customer_id), customer_name = ?, customer_phone = ?, customer_address = ?, shipping_method = COALESCE(?, shipping_method), payment_status = COALESCE(?, payment_status), payment_ref = COALESCE(?, payment_ref), paid_at = COALESCE(?, paid_at), note = ? WHERE id = ?"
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
            "INSERT INTO orders (id, order_code, customer_id, customer_name, customer_phone, customer_address, payment_method, shipping_method, payment_status, payment_ref, paid_at, note, items_json, subtotal, shipping_fee, total_amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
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
            UPDATE orders
            SET payment_status = 'PAID',
                payment_ref = ?,
                paid_at = ?,
                status = CASE WHEN status = 'Chờ xác nhận' THEN 'Đã xác nhận' ELSE status END
            WHERE id = ?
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
        String sql = "DELETE FROM orders WHERE id = ?";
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
                COALESCE(SUM(CASE WHEN status = 'Hoàn tất' AND payment_status = 'PAID' THEN total_amount ELSE 0 END), 0) AS totalRevenue,
                COALESCE(SUM(CASE WHEN status = 'Chờ xác nhận' THEN 1 ELSE 0 END), 0) AS pendingOrderCount
            FROM orders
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
