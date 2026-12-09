package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import com.vphone.util.JsonUtils;
import com.vphone.util.StringUtils;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ArticleDao {

    public static String toSlug(String input) {
        if (input == null || input.isBlank()) return "bai-viet";
        String norm = StringUtils.normalizeVn(input)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("^-+|-+$", "");
        return norm.isEmpty() ? "bai-viet" : norm;
    }

    private Map<String, Object> mapRow(ResultSet rs) throws SQLException {
        Map<String, Object> a = new HashMap<>();
        String id = rs.getString("id");
        String title = rs.getString("title");
        String slug = rs.getString("slug");
        if (slug == null || slug.isBlank()) {
            slug = toSlug(title);
        }
        List<?> contentList = JsonUtils.fromJson(rs.getString("content_json"), List.class);
        String htmlContent = rs.getString("html_content");
        if ((htmlContent == null || htmlContent.isBlank()) && contentList != null && !contentList.isEmpty()) {
            StringBuilder sb = new StringBuilder();
            for (Object p : contentList) {
                if (p != null && !String.valueOf(p).isBlank()) {
                    sb.append("<p>").append(String.valueOf(p)).append("</p>");
                }
            }
            htmlContent = sb.toString();
        }

        a.put("id", id);
        a.put("slug", slug);
        a.put("title", title);
        a.put("category", rs.getString("category"));
        a.put("readTime", rs.getString("read_time"));
        a.put("publishedAt", rs.getString("published_at"));
        a.put("author", rs.getString("author"));
        a.put("excerpt", rs.getString("excerpt"));
        a.put("content", contentList);
        a.put("htmlContent", htmlContent != null ? htmlContent : "");
        a.put("image", rs.getString("image"));
        a.put("isVisible", rs.getInt("is_visible") == 1);
        return a;
    }

    public List<Map<String, Object>> findArticles(String q, String sortBy, String sortDir) throws SQLException {
        String col = "title".equalsIgnoreCase(sortBy) ? "title" : "published_at";
        String dir = "asc".equalsIgnoreCase(sortDir) ? "ASC" : "DESC";

        List<Map<String, Object>> list = new ArrayList<>();
        Connection c = DatabaseConfig.getConnection();
        try (Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT * FROM articles ORDER BY " + col + " " + dir)) {
            while (rs.next()) {
                if (q != null && !q.trim().isEmpty()) {
                    String normQ = StringUtils.normalizeVn(q);
                    String normTarget = StringUtils.normalizeVn(rs.getString("title") + " " + rs.getString("excerpt") + " " + rs.getString("category"));
                    if (!normTarget.contains(normQ)) continue;
                }
                list.add(mapRow(rs));
            }
        }
        return list;
    }

    public Map<String, Object> findBySlugOrId(String slugOrId) throws SQLException {
        if (slugOrId == null || slugOrId.isBlank()) return null;
        String target = slugOrId.trim().toLowerCase();
        Connection c = DatabaseConfig.getConnection();
        String sql = "SELECT * FROM articles WHERE LOWER(slug) = ? OR id = ?" + DatabaseConfig.limitClause(1);
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, target);
            ps.setString(2, slugOrId.trim());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRow(rs);
                }
            }
        }
        // Fallback: match generated slug from title for legacy rows with NULL slug
        for (Map<String, Object> a : findArticles(null, "publishedAt", "desc")) {
            String s = (String) a.get("slug");
            if (target.equalsIgnoreCase(s)) {
                return a;
            }
        }
        return null;
    }

    public void saveArticle(Map<String, Object> a) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = (String) a.get("id");
        String slug = (String) a.get("slug");
        String title = (String) a.get("title");
        String cat = (String) a.get("category");
        String rt = (String) a.get("readTime");
        String pub = (String) a.get("publishedAt");
        String auth = (String) a.get("author");
        String exc = (String) a.get("excerpt");
        String cJson = JsonUtils.toJson(a.get("content"));
        String hContent = (String) a.getOrDefault("htmlContent", "");
        String img = (String) a.get("image");
        int vis = Boolean.TRUE.equals(a.get("isVisible")) ? 1 : 0;

        try (PreparedStatement up = c.prepareStatement(
            "UPDATE articles SET slug = ?, title = ?, category = ?, read_time = ?, published_at = ?, author = ?, excerpt = ?, content_json = ?, html_content = ?, image = ?, is_visible = ? WHERE id = ?"
        )) {
            up.setString(1, slug);
            up.setString(2, title);
            up.setString(3, cat);
            up.setString(4, rt);
            up.setString(5, pub);
            up.setString(6, auth);
            up.setString(7, exc);
            up.setString(8, cJson);
            up.setString(9, hContent);
            up.setString(10, img);
            up.setInt(11, vis);
            up.setString(12, id);
            if (up.executeUpdate() > 0) return;
        }
        try (PreparedStatement ins = c.prepareStatement(
            "INSERT INTO articles (id, slug, title, category, read_time, published_at, author, excerpt, content_json, html_content, image, is_visible) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        )) {
            ins.setString(1, id);
            ins.setString(2, slug);
            ins.setString(3, title);
            ins.setString(4, cat);
            ins.setString(5, rt);
            ins.setString(6, pub);
            ins.setString(7, auth);
            ins.setString(8, exc);
            ins.setString(9, cJson);
            ins.setString(10, hContent);
            ins.setString(11, img);
            ins.setInt(12, vis);
            ins.executeUpdate();
        }
    }

    public void deleteArticle(String id) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "DELETE FROM articles WHERE id = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.execute();
        }
    }

    public int countArticles() throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        try (PreparedStatement ps = c.prepareStatement("SELECT COUNT(*) FROM articles");
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }
}
