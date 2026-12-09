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
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ImportReceiptDao {

    private Map<String, Object> mapRow(ResultSet rs) throws SQLException {
        Map<String, Object> r = new HashMap<>();
        List<?> items = JsonUtils.fromJson(rs.getString("items_json"), List.class);

        r.put("id", rs.getString("id"));
        r.put("receiptCode", rs.getString("receipt_code"));
        r.put("supplierId", rs.getString("supplier_id"));
        r.put("supplierName", rs.getString("supplier_name"));
        r.put("items", items != null ? items : Collections.emptyList());
        r.put("totalQuantity", rs.getInt("total_quantity"));
        r.put("totalAmount", rs.getLong("total_amount"));
        r.put("paidAmount", rs.getLong("paid_amount"));
        r.put("paymentStatus", rs.getString("payment_status") != null ? rs.getString("payment_status") : "Đã thanh toán");
        r.put("status", rs.getString("status") != null ? rs.getString("status") : "Hoàn tất");
        r.put("warehouse", rs.getString("warehouse") != null ? rs.getString("warehouse") : "Kho Tổng VPhone");
        r.put("note", rs.getString("note") != null ? rs.getString("note") : "");
        r.put("createdAt", rs.getString("created_at"));
        return r;
    }

    public List<Map<String, Object>> findReceipts(
            String q,
            String supplierId,
            String status,
            String sortBy,
            String sortDir
    ) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        StringBuilder sql = new StringBuilder("SELECT * FROM import_receipts WHERE 1=1 ");
        List<Object> params = new ArrayList<>();

        if (supplierId != null && !supplierId.isBlank() && !"all".equalsIgnoreCase(supplierId)) {
            sql.append("AND supplier_id = ? ");
            params.add(supplierId);
        }
        if (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status)) {
            sql.append("AND status = ? ");
            params.add(status);
        }

        Map<String, String> colMap = Map.of(
            "receiptCode", "receipt_code",
            "supplierName", "supplier_name",
            "totalAmount", "total_amount",
            "totalQuantity", "total_quantity",
            "status", "status",
            "createdAt", "created_at"
        );
        String col = colMap.getOrDefault(sortBy != null ? sortBy : "createdAt", "created_at");
        String dir = "asc".equalsIgnoreCase(sortDir) ? "ASC" : "DESC";
        sql.append("ORDER BY ").append(col).append(" ").append(dir);

        List<Map<String, Object>> list = new ArrayList<>();
        try (PreparedStatement ps = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (q != null && !q.trim().isEmpty()) {
                        String normQ = StringUtils.normalizeVn(q);
                        String target = StringUtils.normalizeVn(
                            rs.getString("receipt_code") + " " +
                            rs.getString("supplier_name") + " " +
                            rs.getString("warehouse") + " " +
                            rs.getString("items_json")
                        );
                        if (!target.contains(normQ)) continue;
                    }
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public Map<String, Object> findById(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT * FROM import_receipts WHERE id = ?")) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return mapRow(rs);
            }
        }
        return null;
    }

    public void saveReceipt(Map<String, Object> r) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = (String) r.get("id");
        String code = (String) r.get("receiptCode");
        String supId = (String) r.get("supplierId");
        String supName = (String) r.get("supplierName");
        String itemsJson = JsonUtils.toJson(r.get("items"));
        int totalQty = ((Number) r.getOrDefault("totalQuantity", 0)).intValue();
        long totalAmt = ((Number) r.getOrDefault("totalAmount", 0L)).longValue();
        long paidAmt = ((Number) r.getOrDefault("paidAmount", 0L)).longValue();
        String payStatus = (String) r.getOrDefault("paymentStatus", "Đã thanh toán");
        String status = (String) r.getOrDefault("status", "Hoàn tất");
        String wh = (String) r.getOrDefault("warehouse", "Kho Tổng VPhone");
        String note = (String) r.getOrDefault("note", "");
        String createdAt = r.get("createdAt") != null ? (String) r.get("createdAt") : Instant.now().toString();

        try (PreparedStatement up = c.prepareStatement(
            "UPDATE import_receipts SET supplier_id = ?, supplier_name = ?, items_json = ?, total_quantity = ?, total_amount = ?, paid_amount = ?, payment_status = ?, status = ?, warehouse = ?, note = ? WHERE id = ?"
        )) {
            up.setString(1, supId);
            up.setString(2, supName);
            up.setString(3, itemsJson);
            up.setInt(4, totalQty);
            up.setLong(5, totalAmt);
            up.setLong(6, paidAmt);
            up.setString(7, payStatus);
            up.setString(8, status);
            up.setString(9, wh);
            up.setString(10, note);
            up.setString(11, id);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement(
            "INSERT INTO import_receipts (id, receipt_code, supplier_id, supplier_name, items_json, total_quantity, total_amount, paid_amount, payment_status, status, warehouse, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )) {
            ins.setString(1, id);
            ins.setString(2, code);
            ins.setString(3, supId);
            ins.setString(4, supName);
            ins.setString(5, itemsJson);
            ins.setInt(6, totalQty);
            ins.setLong(7, totalAmt);
            ins.setLong(8, paidAmt);
            ins.setString(9, payStatus);
            ins.setString(10, status);
            ins.setString(11, wh);
            ins.setString(12, note);
            ins.setString(13, createdAt);
            ins.executeUpdate();
        }
    }

    public void deleteReceipt(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("DELETE FROM import_receipts WHERE id = ?")) {
            ps.setString(1, id);
            ps.executeUpdate();
        }
    }

    public int countReceipts() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM import_receipts");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    public Map<String, Object> getImportStats() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        Map<String, Object> stats = new HashMap<>();
        String sql = """
            SELECT COUNT(*) AS cnt,
                   COALESCE(SUM(CASE WHEN status = 'Hoàn tất' THEN total_amount ELSE 0 END), 0) AS total_cost
            FROM import_receipts
        """;
        try (PreparedStatement ps = c.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            if (rs.next()) {
                stats.put("importCount", rs.getInt("cnt"));
                stats.put("totalImportCost", rs.getLong("total_cost"));
            }
        }
        return stats;
    }
}

