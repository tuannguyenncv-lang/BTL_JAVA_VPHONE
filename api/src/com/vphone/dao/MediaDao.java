package com.vphone.dao;

import com.vphone.config.DatabaseConfig;
import com.vphone.util.StringUtils;
import java.io.File;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class MediaDao {

    public Map<String, Object> getMediaList(String folderId, String q) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        List<Map<String, Object>> allFolders = new ArrayList<>();
        try (Statement st = c.createStatement();
             ResultSet rs = st.executeQuery("SELECT * FROM media_folders ORDER BY name ASC")) {
            while (rs.next()) {
                Map<String, Object> f = new HashMap<>();
                f.put("id", rs.getString("id"));
                f.put("name", rs.getString("name"));
                f.put("parentId", rs.getString("parent_id"));
                f.put("createdAt", rs.getString("created_at"));
                allFolders.add(f);
            }
        }

        // Build breadcrumbs
        List<Map<String, Object>> breadcrumbs = new ArrayList<>();
        String cur = folderId;
        while (cur != null) {
            String matchId = cur;
            Map<String, Object> found = allFolders.stream()
                .filter(f -> matchId.equals(f.get("id")))
                .findFirst()
                .orElse(null);
            if (found != null) {
                breadcrumbs.add(Map.of("id", found.get("id"), "name", found.get("name")));
                cur = (String) found.get("parentId");
            } else {
                break;
            }
        }
        Collections.reverse(breadcrumbs);

        List<Map<String, Object>> folders = new ArrayList<>();
        List<Map<String, Object>> files = new ArrayList<>();

        if (q != null && !q.trim().isEmpty()) {
            String normQ = StringUtils.normalizeVn(q);
            for (Map<String, Object> f : allFolders) {
                if (StringUtils.normalizeVn((String) f.get("name")).contains(normQ)) folders.add(f);
            }
            try (Statement st = c.createStatement();
                 ResultSet rs = st.executeQuery("SELECT * FROM media_files ORDER BY created_at DESC")) {
                while (rs.next()) {
                    if (StringUtils.normalizeVn(rs.getString("name")).contains(normQ)) {
                        Map<String, Object> fl = new HashMap<>();
                        fl.put("id", rs.getString("id"));
                        fl.put("folderId", rs.getString("folder_id"));
                        fl.put("name", rs.getString("name"));
                        fl.put("url", rs.getString("url"));
                        fl.put("mimeType", rs.getString("mime_type"));
                        fl.put("ext", rs.getString("ext"));
                        fl.put("sizeBytes", rs.getLong("size_bytes"));
                        fl.put("width", rs.getObject("width"));
                        fl.put("height", rs.getObject("height"));
                        fl.put("createdAt", rs.getString("created_at"));
                        files.add(fl);
                    }
                }
            }
        } else {
            for (Map<String, Object> f : allFolders) {
                Object pId = f.get("parentId");
                if (folderId == null) {
                    if (pId == null) folders.add(f);
                } else {
                    if (folderId.equals(pId)) folders.add(f);
                }
            }
            String fSql = folderId == null ? "SELECT * FROM media_files WHERE folder_id IS NULL ORDER BY created_at DESC" : "SELECT * FROM media_files WHERE folder_id = ? ORDER BY created_at DESC";
            try (PreparedStatement ps = c.prepareStatement(fSql)) {
                if (folderId != null) ps.setString(1, folderId);
                try (ResultSet rs = ps.executeQuery()) {
                    while (rs.next()) {
                        Map<String, Object> fl = new HashMap<>();
                        fl.put("id", rs.getString("id"));
                        fl.put("folderId", rs.getString("folder_id"));
                        fl.put("name", rs.getString("name"));
                        fl.put("url", rs.getString("url"));
                        fl.put("mimeType", rs.getString("mime_type"));
                        fl.put("ext", rs.getString("ext"));
                        fl.put("sizeBytes", rs.getLong("size_bytes"));
                        fl.put("width", rs.getObject("width"));
                        fl.put("height", rs.getObject("height"));
                        fl.put("createdAt", rs.getString("created_at"));
                        files.add(fl);
                    }
                }
            }
        }

        Map<String, Object> res = new HashMap<>();
        res.put("folders", folders);
        res.put("files", files);
        res.put("breadcrumbs", breadcrumbs);
        res.put("allFolders", allFolders);
        res.put("totalCount", folders.size() + files.size());
        return res;
    }

    public void insertMediaFile(String id, String folderId, String name, String url, String mimeType, String ext, long sizeBytes) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String sql = "INSERT INTO media_files (id, folder_id, name, url, mime_type, ext, size_bytes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.setString(2, folderId);
            ps.setString(3, name);
            ps.setString(4, url);
            ps.setString(5, mimeType);
            ps.setString(6, ext);
            ps.setLong(7, sizeBytes);
            ps.setString(8, Instant.now().toString());
            ps.executeUpdate();
        }
    }

    public void createMediaFolder(String name, String parentId) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String id = "fld-" + System.currentTimeMillis();
        String sql = "INSERT INTO media_folders (id, name, parent_id, created_at) VALUES (?, ?, ?, ?)";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, id);
            ps.setString(2, name);
            ps.setString(3, parentId);
            ps.setString(4, Instant.now().toString());
            ps.executeUpdate();
        }
    }

    public void renameMedia(String type, String id, String name) throws SQLException {
        Connection c = DatabaseConfig.getConnection();
        String table = "folder".equalsIgnoreCase(type) ? "media_folders" : "media_files";
        String sql = "UPDATE " + table + " SET name = ? WHERE id = ?";
        try (PreparedStatement ps = c.prepareStatement(sql)) {
            ps.setString(1, name);
            ps.setString(2, id);
            ps.executeUpdate();
        }
    }

    public void moveMedia(List<Map<String, String>> items, String targetFolderId) throws SQLException {
        if (items == null) return;
        Connection c = DatabaseConfig.getConnection();
        for (Map<String, String> item : items) {
            String type = item.get("type");
            String id = item.get("id");
            if ("folder".equalsIgnoreCase(type)) {
                try (PreparedStatement ps = c.prepareStatement("UPDATE media_folders SET parent_id = ? WHERE id = ?")) {
                    ps.setString(1, targetFolderId);
                    ps.setString(2, id);
                    ps.executeUpdate();
                }
            } else {
                try (PreparedStatement ps = c.prepareStatement("UPDATE media_files SET folder_id = ? WHERE id = ?")) {
                    ps.setString(1, targetFolderId);
                    ps.setString(2, id);
                    ps.executeUpdate();
                }
            }
        }
    }

    public void deleteMedia(List<Map<String, String>> items) throws SQLException {
        if (items == null) return;
        Connection c = DatabaseConfig.getConnection();
        for (Map<String, String> item : items) {
            String type = item.get("type");
            String id = item.get("id");
            if ("folder".equalsIgnoreCase(type)) {
                try (PreparedStatement ps = c.prepareStatement("DELETE FROM media_folders WHERE id = ?")) {
                    ps.setString(1, id);
                    ps.executeUpdate();
                }
            } else {
                String fileUrl = null;
                try (PreparedStatement ps = c.prepareStatement("SELECT url FROM media_files WHERE id = ?")) {
                    ps.setString(1, id);
                    try (ResultSet rs = ps.executeQuery()) {
                        if (rs.next()) fileUrl = rs.getString(1);
                    }
                }
                if (fileUrl != null && fileUrl.startsWith("/uploads/")) {
                    String uploadsDir = System.getenv("UPLOAD_DIR") != null && !System.getenv("UPLOAD_DIR").isBlank()
                            ? System.getenv("UPLOAD_DIR")
                            : "storage/uploads";
                    String filename = fileUrl.substring("/uploads/".length());
                    File f = new File(uploadsDir, filename);
                    if (f.exists()) f.delete();
                }
                try (PreparedStatement ps = c.prepareStatement("DELETE FROM media_files WHERE id = ?")) {
                    ps.setString(1, id);
                    ps.executeUpdate();
                }
            }
        }
    }
}

