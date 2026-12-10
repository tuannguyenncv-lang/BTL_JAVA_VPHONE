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

public class ProductDao {

    public static String toSlug(String input) {
        if (input == null || input.isBlank()) return "san-pham";
        String norm = StringUtils.normalizeVn(input)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("^-+|-+$", "");
        return norm.isEmpty() ? "san-pham" : norm;
    }

    private Map<String, Object> mapRow(ResultSet rs) throws SQLException {
        Map<String, Object> p = new HashMap<>();
        String name = rs.getString("name");
        String slug = rs.getString("slug");
        if (slug == null || slug.isBlank()) {
            slug = toSlug(name);
        }
        String description = rs.getString("description");
        String htmlDescription = rs.getString("html_description");
        if ((htmlDescription == null || htmlDescription.isBlank()) && description != null && !description.isBlank()) {
            htmlDescription = "<p>" + description + "</p>";
        }
        List<?> gallery = JsonUtils.fromJson(rs.getString("gallery_json"), List.class);

        int stockQty = rs.getObject("stock_quantity") != null ? rs.getInt("stock_quantity") : (rs.getInt("in_stock") == 1 ? 10 : 0);
        long costPrice = rs.getObject("cost_price") != null ? rs.getLong("cost_price") : 0L;

        p.put("id", rs.getString("id"));
        p.put("slug", slug);
        p.put("name", name);
        p.put("brand", rs.getString("brand"));
        p.put("category", rs.getString("category"));
        p.put("price", rs.getLong("price"));
        p.put("originalPrice", rs.getLong("original_price") > 0 ? rs.getLong("original_price") : null);
        p.put("costPrice", costPrice);
        p.put("stockQuantity", stockQty);
        p.put("supplierId", rs.getString("supplier_id"));
        p.put("statusNote", rs.getString("status_note"));
        p.put("image", rs.getString("image"));
        p.put("gallery", gallery != null ? gallery : Collections.emptyList());
        p.put("storages", JsonUtils.fromJson(rs.getString("storages_json"), List.class));
        p.put("colors", JsonUtils.fromJson(rs.getString("colors_json"), List.class));
        p.put("description", description != null ? description : "");
        p.put("htmlDescription", htmlDescription != null ? htmlDescription : "");
        p.put("specs", JsonUtils.fromJson(rs.getString("specs_json"), List.class));
        p.put("inStock", rs.getInt("in_stock") == 1);
        p.put("isVisible", rs.getInt("is_visible") == 1);
        p.put("createdAt", rs.getString("created_at"));
        return p;
    }

    public List<Map<String, Object>> findProducts(String q, String category, String status, String sortBy, String sortDir) throws SQLException {
        StringBuilder sql = new StringBuilder("SELECT * FROM products WHERE 1=1 ");
        List<Object> params = new ArrayList<>();

        if (category != null && !category.isEmpty() && !category.equals("all")) {
            sql.append("AND category = ? ");
            params.add(category);
        }

        if ("visible".equalsIgnoreCase(status)) {
            sql.append("AND is_visible = 1 ");
        } else if ("hidden".equalsIgnoreCase(status)) {
            sql.append("AND is_visible = 0 ");
        }

        String col = "created_at";
        if (sortBy != null && !sortBy.trim().isEmpty()) {
            Map<String, String> colMap = Map.of(
                "name", "name",
                "price", "price",
                "brand", "brand",
                "category", "category",
                "createdAt", "created_at",
                "isVisible", "is_visible"
            );
            col = colMap.getOrDefault(sortBy, "created_at");
        }
        String dir = "asc".equalsIgnoreCase(sortDir) ? "ASC" : "DESC";

        sql.append("ORDER BY ").append(col).append(" ").append(dir);

        List<Map<String, Object>> list = new ArrayList<>();
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    if (q != null && !q.trim().isEmpty()) {
                        String normQ = StringUtils.normalizeVn(q);
                        String normTarget = StringUtils.normalizeVn(rs.getString("name") + " " + rs.getString("brand") + " " + rs.getString("description"));
                        if (!normTarget.contains(normQ)) {
                            continue;
                        }
                    }
                    list.add(mapRow(rs));
                }
            }
        }
        return list;
    }

    public Map<String, Object> findBySlugOrId(String slugOrId) throws SQLException {
        if (slugOrId == null || slugOrId.isBlank()) return null;
        String target = slugOrId.trim().toLowerCase();
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT * FROM products WHERE LOWER(slug) = ? OR id = ?" + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, target);
            ps.setString(2, slugOrId.trim());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRow(rs);
                }
            }
        }
        for (Map<String, Object> p : findProducts(null, null, null, "createdAt", "desc")) {
            String s = (String) p.get("slug");
            if (target.equalsIgnoreCase(s)) {
                return p;
            }
        }
        return null;
    }

    public void saveProduct(Map<String, Object> p) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = (String) p.get("id");
        String slug = (String) p.get("slug");
        String name = (String) p.get("name");
        String brand = (String) p.get("brand");
        String category = (String) p.get("category");
        long price = ((Number) p.get("price")).longValue();
        Long origPrice = p.get("originalPrice") != null ? ((Number) p.get("originalPrice")).longValue() : null;
        String statusNote = (String) p.get("statusNote");
        String image = (String) p.get("image");
        String galleryJson = JsonUtils.toJson(p.get("gallery"));
        String storagesJson = JsonUtils.toJson(p.get("storages"));
        String colorsJson = JsonUtils.toJson(p.get("colors"));
        String desc = (String) p.get("description");
        String htmlDesc = (String) p.getOrDefault("htmlDescription", "");
        String specsJson = JsonUtils.toJson(p.get("specs"));
        Integer stockQty = p.get("stockQuantity") instanceof Number ? ((Number) p.get("stockQuantity")).intValue() : null;
        boolean inStock = stockQty != null
            ? stockQty > 0 && !Boolean.FALSE.equals(p.get("inStock"))
            : Boolean.TRUE.equals(p.get("inStock"));
        int inStockInt = inStock ? 1 : 0;
        int isVisibleInt = Boolean.TRUE.equals(p.get("isVisible")) ? 1 : 0;
        String createdAt = p.containsKey("createdAt") && p.get("createdAt") != null ? (String) p.get("createdAt") : Instant.now().toString();
        Long costPrice = p.get("costPrice") instanceof Number ? ((Number) p.get("costPrice")).longValue() : null;
        String supplierId = (String) p.get("supplierId");

        try (PreparedStatement up = c.prepareStatement(
            "UPDATE products SET slug = ?, name = ?, brand = ?, category = ?, price = ?, original_price = ?, status_note = ?, image = ?, gallery_json = ?, storages_json = ?, colors_json = ?, description = ?, html_description = ?, specs_json = ?, in_stock = ?, is_visible = ?, stock_quantity = COALESCE(?, stock_quantity), cost_price = COALESCE(?, cost_price), supplier_id = COALESCE(?, supplier_id) WHERE id = ?"
        )) {
            up.setString(1, slug);
            up.setString(2, name);
            up.setString(3, brand);
            up.setString(4, category);
            up.setLong(5, price);
            if (origPrice != null) up.setLong(6, origPrice); else up.setNull(6, java.sql.Types.BIGINT);
            up.setString(7, statusNote);
            up.setString(8, image);
            up.setString(9, galleryJson);
            up.setString(10, storagesJson);
            up.setString(11, colorsJson);
            up.setString(12, desc);
            up.setString(13, htmlDesc);
            up.setString(14, specsJson);
            up.setInt(15, inStockInt);
            up.setInt(16, isVisibleInt);
            if (stockQty != null) up.setInt(17, Math.max(0, stockQty)); else up.setNull(17, java.sql.Types.INTEGER);
            if (costPrice != null) up.setLong(18, costPrice); else up.setNull(18, java.sql.Types.BIGINT);
            up.setString(19, supplierId);
            up.setString(20, id);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement(
            "INSERT INTO products (id, slug, name, brand, category, price, original_price, status_note, image, gallery_json, storages_json, colors_json, description, html_description, specs_json, in_stock, is_visible, created_at, stock_quantity, cost_price, supplier_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )) {
            ins.setString(1, id);
            ins.setString(2, slug);
            ins.setString(3, name);
            ins.setString(4, brand);
            ins.setString(5, category);
            ins.setLong(6, price);
            if (origPrice != null) ins.setLong(7, origPrice); else ins.setNull(7, java.sql.Types.BIGINT);
            ins.setString(8, statusNote);
            ins.setString(9, image);
            ins.setString(10, galleryJson);
            ins.setString(11, storagesJson);
            ins.setString(12, colorsJson);
            ins.setString(13, desc);
            ins.setString(14, htmlDesc);
            ins.setString(15, specsJson);
            ins.setInt(16, inStockInt);
            ins.setInt(17, isVisibleInt);
            ins.setString(18, createdAt);
            if (stockQty != null) ins.setInt(19, Math.max(0, stockQty)); else ins.setNull(19, java.sql.Types.INTEGER);
            if (costPrice != null) ins.setLong(20, costPrice); else ins.setNull(20, java.sql.Types.BIGINT);
            ins.setString(21, supplierId);
            ins.executeUpdate();
        }
    }

    public void adjustStockAndCost(
            String productId,
            int deltaQty,
            Long costPrice,
            Long newSellPrice,
            String supplierId
    ) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        int currentStock = 0;
        try (PreparedStatement ps = c.prepareStatement("SELECT stock_quantity, in_stock FROM products WHERE id = ?")) {
            ps.setString(1, productId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) return;
                currentStock = rs.getObject("stock_quantity") != null
                    ? rs.getInt("stock_quantity")
                    : (rs.getInt("in_stock") == 1 ? 10 : 0);
            }
        }
        int nextStock = Math.max(0, currentStock + deltaQty);
        int nextInStock = nextStock > 0 ? 1 : 0;

        StringBuilder sql = new StringBuilder("UPDATE products SET stock_quantity = ?, in_stock = ? ");
        List<Object> params = new ArrayList<>();
        params.add(nextStock);
        params.add(nextInStock);

        if (costPrice != null && costPrice > 0) {
            sql.append(", cost_price = ? ");
            params.add(costPrice);
        }
        if (newSellPrice != null && newSellPrice > 0) {
            sql.append(", price = ? ");
            params.add(newSellPrice);
        }
        if (supplierId != null && !supplierId.isBlank()) {
            sql.append(", supplier_id = ? ");
            params.add(supplierId);
        }
        sql.append("WHERE id = ?");
        params.add(productId);

        try (PreparedStatement ps = c.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            ps.executeUpdate();
        }
    }

    public void deleteProduct(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM products WHERE id = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.execute();
        }
    }

    public int countProducts() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM products");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}
