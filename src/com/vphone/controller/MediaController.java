package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.MediaService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class MediaController {
    private final MediaService mediaService = new MediaService();

    public void handle(HttpExchange ex, String path, String method, Map<String, String> qMap) throws Exception {
        if ("/api/media/list".equals(path)) {
            Map<String, Object> list = mediaService.getMediaList(qMap.get("folderId"), qMap.get("q"));
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", list));
        } else if ("/api/media/create_folder".equals(path)) {
            Map<String, Object> b = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            mediaService.createFolder((String) b.get("name"), (String) b.get("parentId"));
            HttpUtils.sendJson(ex, 201, Map.of("success", true));
        } else if ("/api/media/rename".equals(path)) {
            Map<String, Object> b = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            mediaService.renameMedia((String) b.get("type"), (String) b.get("id"), (String) b.get("name"));
            HttpUtils.sendJson(ex, 200, Map.of("success", true));
        } else if ("/api/media/move".equals(path)) {
            Map<String, Object> b = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            mediaService.moveMedia((List<Map<String, String>>) b.get("items"), (String) b.get("targetFolderId"));
            HttpUtils.sendJson(ex, 200, Map.of("success", true));
        } else if ("/api/media/delete".equals(path)) {
            Map<String, Object> b = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            mediaService.deleteMedia((List<Map<String, String>>) b.get("items"));
            HttpUtils.sendJson(ex, 200, Map.of("success", true));
        } else if ("/api/media/upload".equals(path)) {
            handleUpload(ex);
        } else {
            HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Endpoint không tồn tại"));
        }
    }

    private void handleUpload(HttpExchange ex) throws Exception {
        String ct = ex.getRequestHeaders().getFirst("Content-Type");
        if (ct != null && ct.contains("multipart/form-data")) {
            String boundary = ct.substring(ct.indexOf("boundary=") + 9);
            byte[] raw = ex.getRequestBody().readAllBytes();
            List<Map<String, Object>> files = mediaService.uploadMultipart(raw, boundary, null);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", Map.of("files", files)));
        } else {
            Map<String, Object> b = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            String base64 = (String) b.get("base64");
            String name = (String) b.getOrDefault("name", "upload_" + System.currentTimeMillis() + ".jpg");
            String folderId = (String) b.get("folderId");

            List<Map<String, Object>> files = mediaService.uploadBase64(base64, name, folderId);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", Map.of("files", files)));
        }
    }
}

