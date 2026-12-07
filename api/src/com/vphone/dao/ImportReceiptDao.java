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
        String sql = """
            INSERT INTO import_receipts (
                id, receipt_code, supplier_id, supplier_name, items_json,
                total_quantity, total_amount, paid_amount, payment_status,
                status, warehouse, note, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                supplier_id = excluded.supplier_id,
                supplier_name = excluded.supplier_name,
                items_json = excluded.items_json,
                total_quantity = excluded.total_quantity,
                total_amount = excluded.total_amount,
                paid_amount = excluded.paid_amount,
                payment_status = excluded.payment_status,
                status = excluded.status,
                warehouse = excluded.warehouse,
                note = excluded.note
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, (String) r.get("id"));
            ps.setString(2, (String) r.get("receiptCode"));
            ps.setString(3, (String) r.get("supplierId"));
            ps.setString(4, (String) r.get("supplierName"));
            ps.setString(5, JsonUtils.toJson(r.get("items")));
            ps.setInt(6, ((Number) r.getOrDefault("totalQuantity", 0)).intValue());
            ps.setLong(7, ((Number) r.getOrDefault("totalAmount", 0L)).longValue());
            ps.setLong(8, ((Number) r.getOrDefault("paidAmount", 0L)).longValue());
            ps.setString(9, (String) r.getOrDefault("paymentStatus", "Đã thanh toán"));
            ps.setString(10, (String) r.getOrDefault("status", "Hoàn tất"));
            ps.setString(11, (String) r.getOrDefault("warehouse", "Kho Tổng VPhone"));
            ps.setString(12, (String) r.getOrDefault("note", ""));
            ps.setString(13, r.get("createdAt") != null ? (String) r.get("createdAt") : Instant.now().toString());
            ps.executeUpdate();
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

