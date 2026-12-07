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
        String sql = """
            INSERT INTO suppliers (
                id, code, name, contact_person, phone, email, address,
                tax_code, bank_account, note, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                code = excluded.code,
                name = excluded.name,
                contact_person = excluded.contact_person,
                phone = excluded.phone,
                email = excluded.email,
                address = excluded.address,
                tax_code = excluded.tax_code,
                bank_account = excluded.bank_account,
                note = excluded.note,
                status = excluded.status
        """;
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, (String) s.get("id"));
            ps.setString(2, (String) s.get("code"));
            ps.setString(3, (String) s.get("name"));
            ps.setString(4, (String) s.getOrDefault("contactPerson", ""));
            ps.setString(5, (String) s.getOrDefault("phone", ""));
            ps.setString(6, (String) s.getOrDefault("email", ""));
            ps.setString(7, (String) s.getOrDefault("address", ""));
            ps.setString(8, (String) s.getOrDefault("taxCode", ""));
            ps.setString(9, (String) s.getOrDefault("bankAccount", ""));
            ps.setString(10, (String) s.getOrDefault("note", ""));
            ps.setString(11, (String) s.getOrDefault("status", "Đang hợp tác"));
            ps.setString(12, s.get("createdAt") != null ? (String) s.get("createdAt") : Instant.now().toString());
            ps.executeUpdate();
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

