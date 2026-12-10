package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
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

public class SupplierDao {

    private Map<String, Object> mapRow(ResultSet rs, Map<String, long[]> importAgg) throws SQLException {
        Map<String, Object> s = new HashMap<>();
        String id = rs.getString("id");
        long[] agg = importAgg.getOrDefault(id, new long[] {0L, 0L});

        s.put("id", id);
        s.put("code", rs.getString("code"));
        s.put("name", rs.getString("name"));
        s.put("contactPerson", rs.getString("contact_person") != null ? rs.getString("contact_person") : "");
        s.put("phone", rs.getString("phone") != null ? rs.getString("phone") : "");
        s.put("email", rs.getString("email") != null ? rs.getString("email") : "");
        s.put("address", rs.getString("address") != null ? rs.getString("address") : "");
        s.put("taxCode", rs.getString("tax_code") != null ? rs.getString("tax_code") : "");
        s.put("bankAccount", rs.getString("bank_account") != null ? rs.getString("bank_account") : "");
        s.put("note", rs.getString("note") != null ? rs.getString("note") : "");
        s.put("status", rs.getString("status") != null ? rs.getString("status") : "Đang hợp tác");
        s.put("createdAt", rs.getString("created_at"));
        s.put("importCount", agg[0]);
        s.put("totalImportedAmount", agg[1]);
        return s;
    }

    private Map<String, long[]> loadImportAggregates(Connection c) throws SQLException {
        Map<String, long[]> map = new HashMap<>();
        String sql = """
            SELECT supplier_id, COUNT(*) AS cnt, COALESCE(SUM(total_amount), 0) AS total_amt
            FROM import_receipts
            WHERE status != 'Đã hủy'
            GROUP BY supplier_id
        """;
        try (PreparedStatement ps = c.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                map.put(rs.getString("supplier_id"), new long[] {
                    rs.getLong("cnt"),
                    rs.getLong("total_amt")
                });
            }
        }
        return map;
    }

    public List<Map<String, Object>> findSuppliers(String q, String status, String sortBy, String sortDir) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        Map<String, long[]> importAgg = loadImportAggregates(c);

        StringBuilder sql = new StringBuilder("SELECT * FROM suppliers WHERE 1=1 ");
        List<Object> params = new ArrayList<>();
        if (status != null && !status.isBlank() && !"all".equalsIgnoreCase(status)) {
            sql.append("AND status = ? ");
            params.add(status);
        }

        Map<String, String> colMap = Map.of(
            "code", "code",
            "name", "name",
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
                            rs.getString("code") + " " +
                            rs.getString("name") + " " +
                            rs.getString("contact_person") + " " +
                            rs.getString("phone") + " " +
                            rs.getString("tax_code")
                        );
                        if (!target.contains(normQ)) continue;
                    }
                    list.add(mapRow(rs, importAgg));
                }
            }
        }
        return list;
    }

    public Map<String, Object> findById(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        Map<String, long[]> importAgg = loadImportAggregates(c);
        try (PreparedStatement ps = c.prepareStatement("SELECT * FROM suppliers WHERE id = ?")) {
            ps.setString(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) return mapRow(rs, importAgg);
            }
        }
        return null;
    }

    public void saveSupplier(Map<String, Object> s) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = (String) s.get("id");
        String code = (String) s.get("code");
        String name = (String) s.get("name");
        String contact = (String) s.getOrDefault("contactPerson", "");
        String phone = (String) s.getOrDefault("phone", "");
        String email = (String) s.getOrDefault("email", "");
        String address = (String) s.getOrDefault("address", "");
        String tax = (String) s.getOrDefault("taxCode", "");
        String bank = (String) s.getOrDefault("bankAccount", "");
        String note = (String) s.getOrDefault("note", "");
        String status = (String) s.getOrDefault("status", "Đang hợp tác");
        String createdAt = s.get("createdAt") != null ? (String) s.get("createdAt") : Instant.now().toString();

        try (PreparedStatement up = c.prepareStatement(
            "UPDATE suppliers SET code = ?, name = ?, contact_person = ?, phone = ?, email = ?, address = ?, tax_code = ?, bank_account = ?, note = ?, status = ? WHERE id = ?"
        )) {
            up.setString(1, code);
            up.setString(2, name);
            up.setString(3, contact);
            up.setString(4, phone);
            up.setString(5, email);
            up.setString(6, address);
            up.setString(7, tax);
            up.setString(8, bank);
            up.setString(9, note);
            up.setString(10, status);
            up.setString(11, id);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement(
            "INSERT INTO suppliers (id, code, name, contact_person, phone, email, address, tax_code, bank_account, note, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )) {
            ins.setString(1, id);
            ins.setString(2, code);
            ins.setString(3, name);
            ins.setString(4, contact);
            ins.setString(5, phone);
            ins.setString(6, email);
            ins.setString(7, address);
            ins.setString(8, tax);
            ins.setString(9, bank);
            ins.setString(10, note);
            ins.setString(11, status);
            ins.setString(12, createdAt);
            ins.executeUpdate();
        }
    }

    public void deleteSupplier(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("DELETE FROM suppliers WHERE id = ?")) {
            ps.setString(1, id);
            ps.executeUpdate();
        }
    }

    public int countSuppliers() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM suppliers");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}

