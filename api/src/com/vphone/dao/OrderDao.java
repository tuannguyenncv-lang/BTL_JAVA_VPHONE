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
        String sql = """
            SELECT * FROM orders
            WHERE customer_id = ?
               OR (? != '' AND REPLACE(REPLACE(REPLACE(customer_phone, ' ', ''), '.', ''), '-', '') = ?)
            ORDER BY created_at DESC
        """;
        List<Map<String, Object>> list = new ArrayList<>();
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, customerId);
            ps.setString(2, cleanPhone);
            ps.setString(3, cleanPhone);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(mapOrderRow(rs));
                }
            }
        }
        return list;
    }

    public Map<String, Object> findByOrderCode(String orderCode) throws SQLException {
        if (orderCode == null || orderCode.isBlank()) return null;
        String cleanInput = orderCode.replaceAll("[^A-Za-z0-9]", "").toUpperCase();
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT * FROM orders WHERE UPPER(REPLACE(order_code, '-', '')) = ? OR UPPER(order_code) = ? LIMIT 1";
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
        String sql = """
            INSERT INTO orders (
                id, order_code, customer_id, customer_name, customer_phone, customer_address,
                payment_method, shipping_method, payment_status, payment_ref, paid_at,
                note, items_json, subtotal, shipping_fee, total_amount, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                status = excluded.status,
                customer_id = COALESCE(excluded.customer_id, orders.customer_id),
                customer_name = excluded.customer_name,
                customer_phone = excluded.customer_phone,
                customer_address = excluded.customer_address,
                shipping_method = COALESCE(excluded.shipping_method, orders.shipping_method),
                payment_status = COALESCE(excluded.payment_status, orders.payment_status),
                payment_ref = COALESCE(excluded.payment_ref, orders.payment_ref),
                paid_at = COALESCE(excluded.paid_at, orders.paid_at),
                note = excluded.note
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, (String) o.get("id"));
            ps.setString(2, (String) o.get("orderCode"));
            ps.setString(3, (String) o.get("customerId"));
            ps.setString(4, (String) o.get("customerName"));
            ps.setString(5, (String) o.get("customerPhone"));
            ps.setString(6, (String) o.get("customerAddress"));
            ps.setString(7, (String) o.get("paymentMethod"));
            ps.setString(8, (String) o.getOrDefault("shippingMethod", "Giao hỏa tốc 2H"));
            ps.setString(9, (String) o.getOrDefault("paymentStatus", "UNPAID"));
            ps.setString(10, (String) o.get("paymentRef"));
            ps.setString(11, (String) o.get("paidAt"));
            ps.setString(12, (String) o.get("note"));
            ps.setString(13, JsonUtils.toJson(o.get("items")));
            ps.setLong(14, ((Number) o.getOrDefault("subtotal", 0L)).longValue());
            ps.setLong(15, ((Number) o.getOrDefault("shippingFee", 0L)).longValue());
            ps.setLong(16, ((Number) o.getOrDefault("totalAmount", 0L)).longValue());
            ps.setString(17, (String) o.getOrDefault("status", "Chờ xác nhận"));
            ps.setString(18, o.containsKey("createdAt") && o.get("createdAt") != null ? (String) o.get("createdAt") : Instant.now().toString());
            ps.executeUpdate();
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
                COALESCE(SUM(CASE WHEN status != 'Đã hủy' THEN total_amount ELSE 0 END), 0) AS totalRevenue,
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
