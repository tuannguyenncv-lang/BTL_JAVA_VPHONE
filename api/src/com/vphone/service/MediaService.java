package com.vphone.service;

import com.vphone.dao.MediaDao;
import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class MediaService {
    private final MediaDao mediaDao = new MediaDao();
    private static final String UPLOADS_DIR =
            System.getenv("UPLOAD_DIR") != null && !System.getenv("UPLOAD_DIR").isBlank()
                    ? System.getenv("UPLOAD_DIR")
                    : "storage/uploads";

    public Map<String, Object> getMediaList(String folderId, String q) throws SQLException {
        return mediaDao.getMediaList(folderId, q);
    }

    public void createFolder(String name, String parentId) throws SQLException {
        mediaDao.createMediaFolder(name, parentId);
    }

    public void renameMedia(String type, String id, String name) throws SQLException {
        mediaDao.renameMedia(type, id, name);
    }

    public void moveMedia(List<Map<String, String>> items, String targetFolderId) throws SQLException {
        mediaDao.moveMedia(items, targetFolderId);
    }

    public void deleteMedia(List<Map<String, String>> items) throws SQLException {
        mediaDao.deleteMedia(items);
    }

    public List<Map<String, Object>> uploadBase64(String base64, String name, String folderId) throws Exception {
        new File(UPLOADS_DIR).mkdirs();
        if (base64 != null && base64.contains(",")) {
            base64 = base64.substring(base64.indexOf(",") + 1);
        }
        if (name == null || name.trim().isEmpty()) {
            name = "upload_" + System.currentTimeMillis() + ".jpg";
        }
        String safeName = System.currentTimeMillis() + "-" + name.replaceAll("[^a-zA-Z0-9.-]", "_");
        File outFile = new File(UPLOADS_DIR, safeName);
        byte[] bytes = Base64.getDecoder().decode(base64);
        Files.write(outFile.toPath(), bytes);

        String url = "/uploads/" + safeName;
        String id = "file-" + System.currentTimeMillis();
        mediaDao.insertMediaFile(id, folderId, name, url, "image/jpeg", "jpg", bytes.length);

        Map<String, Object> file = Map.of("id", id, "name", name, "url", url, "sizeBytes", (long) bytes.length);
        return List.of(file);
    }

    public List<Map<String, Object>> uploadMultipart(byte[] data, String boundary, String defaultFolderId) throws Exception {
        new File(UPLOADS_DIR).mkdirs();
        List<Map<String, Object>> created = new ArrayList<>();
        String resolvedFolderId = defaultFolderId;
        byte[] bBytes = ("--" + boundary).getBytes(StandardCharsets.ISO_8859_1);
        int start = indexOf(data, bBytes, 0);

        while (start != -1) {
            int next = indexOf(data, bBytes, start + bBytes.length);
            if (next == -1) break;

            int headEnd = indexOf(data, "\r\n\r\n".getBytes(), start);
            if (headEnd != -1 && headEnd < next) {
                String headers = new String(data, start, headEnd - start, StandardCharsets.UTF_8);
                int contentStart = headEnd + 4;
                int contentEnd = next - 2;
                int len = contentEnd - contentStart;

                if (headers.contains("name=\"folderId\"") && !headers.contains("filename=\"") && len > 0) {
                    String val = new String(data, contentStart, len, StandardCharsets.UTF_8).trim();
                    if (!val.isEmpty() && !"null".equalsIgnoreCase(val)) {
                        resolvedFolderId = val;
                    }
                } else if (headers.contains("filename=\"")) {
                    int fStart = headers.indexOf("filename=\"") + 10;
                    int fEnd = headers.indexOf("\"", fStart);
                    String origName = headers.substring(fStart, fEnd);

                    if (len > 0) {
                        String safeName = System.currentTimeMillis() + "-" + origName.replaceAll("[^a-zA-Z0-9.-]", "_");
                        File dest = new File(UPLOADS_DIR, safeName);
                        byte[] fileBytes = Arrays.copyOfRange(data, contentStart, contentEnd);
                        Files.write(dest.toPath(), fileBytes);

                        String ext = "jpg";
                        int dotIdx = origName.lastIndexOf('.');
                        if (dotIdx >= 0 && dotIdx < origName.length() - 1) {
                            ext = origName.substring(dotIdx + 1).toLowerCase();
                        }
                        String mime = ext.equals("png") ? "image/png" : ext.equals("webp") ? "image/webp" : ext.equals("pdf") ? "application/pdf" : "image/jpeg";

                        String url = "/uploads/" + safeName;
                        String id = "file-" + System.currentTimeMillis() + "-" + (int) (Math.random() * 1000);
                        mediaDao.insertMediaFile(id, resolvedFolderId, origName, url, mime, ext, fileBytes.length);

                        Map<String, Object> fl = new HashMap<>();
                        fl.put("id", id);
                        fl.put("name", origName);
                        fl.put("url", url);
                        fl.put("ext", ext.toUpperCase());
                        fl.put("mimeType", mime);
                        fl.put("sizeBytes", (long) fileBytes.length);
                        created.add(fl);
                    }
                }
            }
            start = next;
        }
        return created;
    }

    private int indexOf(byte[] array, byte[] target, int start) {
        for (int i = start; i <= array.length - target.length; i++) {
            boolean match = true;
            for (int j = 0; j < target.length; j++) {
                if (array[i + j] != target[j]) { match = false; break; }
            }
            if (match) return i;
        }
        return -1;
    }
}

