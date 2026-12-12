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
        String name = rs.getString("ten_san_pham");
        String slug = rs.getString("duong_dan");
        if (slug == null || slug.isBlank()) {
            slug = toSlug(name);
        }
        String description = rs.getString("mo_ta");
        String htmlDescription = rs.getString("mo_ta_html");
        if ((htmlDescription == null || htmlDescription.isBlank()) && description != null && !description.isBlank()) {
            htmlDescription = "<p>" + description + "</p>";
        }
        List<?> gallery = JsonUtils.fromJson(rs.getString("thu_vien_anh_json"), List.class);

        int stockQty = rs.getObject("so_luong_ton") != null ? rs.getInt("so_luong_ton") : (rs.getInt("con_hang") == 1 ? 10 : 0);
        long costPrice = rs.getObject("gia_von") != null ? rs.getLong("gia_von") : 0L;

        p.put("id", rs.getString("ma"));
        p.put("slug", slug);
        p.put("name", name);
        p.put("brand", rs.getString("thuong_hieu"));
        p.put("category", rs.getString("danh_muc"));
        p.put("price", rs.getLong("gia_ban"));
        p.put("originalPrice", rs.getLong("gia_goc") > 0 ? rs.getLong("gia_goc") : null);
        p.put("costPrice", costPrice);
        p.put("stockQuantity", stockQty);
        p.put("supplierId", rs.getString("ma_nha_cung_cap"));
        p.put("statusNote", rs.getString("nhan_trang_thai"));
        p.put("image", rs.getString("anh_dai_dien"));
        p.put("gallery", gallery != null ? gallery : Collections.emptyList());
        parseStoragePayload(rs.getString("dung_luong_json"), p);
        p.put("colors", JsonUtils.fromJson(rs.getString("mau_sac_json"), List.class));
        p.put("description", description != null ? description : "");
        p.put("htmlDescription", htmlDescription != null ? htmlDescription : "");
        p.put("specs", JsonUtils.fromJson(rs.getString("thong_so_json"), List.class));
        p.put("inStock", rs.getInt("con_hang") == 1);
        p.put("isVisible", rs.getInt("hien_thi") == 1);
        p.put("createdAt", rs.getString("ngay_tao"));
        return p;
    }

    public List<Map<String, Object>> findProducts(String q, String category, String status, String sortBy, String sortDir) throws SQLException {
        StringBuilder sql = new StringBuilder("SELECT * FROM san_pham WHERE 1=1 ");
        List<Object> params = new ArrayList<>();

        if (category != null && !category.isEmpty() && !category.equals("all")) {
            sql.append("AND danh_muc = ? ");
            params.add(category);
        }

        if ("visible".equalsIgnoreCase(status)) {
            sql.append("AND hien_thi = 1 ");
        } else if ("hidden".equalsIgnoreCase(status)) {
            sql.append("AND hien_thi = 0 ");
        }

        String col = "ngay_tao";
        if (sortBy != null && !sortBy.trim().isEmpty()) {
            Map<String, String> colMap = Map.of(
                "name", "ten_san_pham",
                "price", "gia_ban",
                "brand", "thuong_hieu",
                "category", "danh_muc",
                "createdAt", "ngay_tao",
                "isVisible", "hien_thi"
            );
            col = colMap.getOrDefault(sortBy, "ngay_tao");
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
                        String normTarget = StringUtils.normalizeVn(rs.getString("ten_san_pham") + " " + rs.getString("thuong_hieu") + " " + rs.getString("mo_ta"));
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
        String sql = "SELECT * FROM san_pham WHERE LOWER(duong_dan) = ? OR ma = ?" + DatabaseConfig.limitClause(1);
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
        String storagesJson = serializeStoragePayload(p);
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
            "UPDATE san_pham SET duong_dan = ?, ten_san_pham = ?, thuong_hieu = ?, danh_muc = ?, gia_ban = ?, gia_goc = ?, nhan_trang_thai = ?, anh_dai_dien = ?, thu_vien_anh_json = ?, dung_luong_json = ?, mau_sac_json = ?, mo_ta = ?, mo_ta_html = ?, thong_so_json = ?, con_hang = ?, hien_thi = ?, so_luong_ton = COALESCE(?, so_luong_ton), gia_von = COALESCE(?, gia_von), ma_nha_cung_cap = COALESCE(?, ma_nha_cung_cap) WHERE ma = ?"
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
            "INSERT INTO san_pham (ma, duong_dan, ten_san_pham, thuong_hieu, danh_muc, gia_ban, gia_goc, nhan_trang_thai, anh_dai_dien, thu_vien_anh_json, dung_luong_json, mau_sac_json, mo_ta, mo_ta_html, thong_so_json, con_hang, hien_thi, ngay_tao, so_luong_ton, gia_von, ma_nha_cung_cap) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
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
        try (PreparedStatement ps = c.prepareStatement("SELECT so_luong_ton, con_hang FROM san_pham WHERE ma = ?")) {
            ps.setString(1, productId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) return;
                currentStock = rs.getObject("so_luong_ton") != null
                    ? rs.getInt("so_luong_ton")
                    : (rs.getInt("con_hang") == 1 ? 10 : 0);
            }
        }
        int nextStock = Math.max(0, currentStock + deltaQty);
        int nextInStock = nextStock > 0 ? 1 : 0;

        StringBuilder sql = new StringBuilder("UPDATE san_pham SET so_luong_ton = ?, con_hang = ? ");
        List<Object> params = new ArrayList<>();
        params.add(nextStock);
        params.add(nextInStock);

        if (costPrice != null && costPrice > 0) {
            sql.append(", gia_von = ? ");
            params.add(costPrice);
        }
        if (newSellPrice != null && newSellPrice > 0) {
            sql.append(", gia_ban = ? ");
            params.add(newSellPrice);
        }
        if (supplierId != null && !supplierId.isBlank()) {
            sql.append(", ma_nha_cung_cap = ? ");
            params.add(supplierId);
        }
        sql.append("WHERE ma = ?");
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
        String sql = "DELETE FROM san_pham WHERE ma = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.execute();
        }
    }

    public int countProducts() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM san_pham");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    @SuppressWarnings("unchecked")
    private static void parseStoragePayload(String raw, Map<String, Object> target) {
        if (raw == null || raw.isBlank()) {
            target.put("storages", Collections.emptyList());
            return;
        }
        String trimmed = raw.trim();
        if (trimmed.startsWith("{")) {
            Map<String, Object> payload = JsonUtils.fromJson(trimmed, Map.class);
            if (payload != null) {
                Object storages = payload.get("storages");
                target.put("storages", storages instanceof List ? storages : Collections.emptyList());
                Map<String, Long> vp = sanitizePriceMap(payload.get("variantPrices"));
                Map<String, Long> vop = sanitizePriceMap(payload.get("variantOriginalPrices"));
                if (!vp.isEmpty()) target.put("variantPrices", vp);
                if (!vop.isEmpty()) target.put("variantOriginalPrices", vop);
                return;
            }
        }
        List<?> list = JsonUtils.fromJson(trimmed, List.class);
        target.put("storages", list != null ? list : Collections.emptyList());
    }

    private static String serializeStoragePayload(Map<String, Object> p) {
        Object storages = p.get("storages");
        List<?> storageList = storages instanceof List ? (List<?>) storages : Collections.emptyList();
        Map<String, Long> vp = sanitizePriceMap(p.get("variantPrices"));
        Map<String, Long> vop = sanitizePriceMap(p.get("variantOriginalPrices"));
        if (vp.isEmpty() && vop.isEmpty()) {
            return JsonUtils.toJson(storageList);
        }
        Map<String, Object> wrapper = new HashMap<>();
        wrapper.put("storages", storageList);
        if (!vp.isEmpty()) wrapper.put("variantPrices", vp);
        if (!vop.isEmpty()) wrapper.put("variantOriginalPrices", vop);
        return JsonUtils.toJson(wrapper);
    }

    private static Map<String, Long> sanitizePriceMap(Object rawObj) {
        Map<String, Long> clean = new HashMap<>();
        if (!(rawObj instanceof Map<?, ?> rawMap)) return clean;
        for (Map.Entry<?, ?> entry : rawMap.entrySet()) {
            if (entry.getKey() == null || !(entry.getValue() instanceof Number num)) continue;
            String key = entry.getKey().toString().trim();
            long val = num.longValue();
            if (!key.isEmpty() && val > 0) {
                clean.put(key, val);
            }
        }
        return clean;
    }
}
