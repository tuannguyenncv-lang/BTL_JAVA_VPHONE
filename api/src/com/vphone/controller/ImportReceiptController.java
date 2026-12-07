package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.ImportReceiptService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class ImportReceiptController {
    private final ImportReceiptService importService = new ImportReceiptService();

    public void handle(HttpExchange ex, String path, String method, Map<String, String> qMap) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            List<Map<String, Object>> list = importService.getReceipts(
                qMap.get("q"),
                qMap.get("supplierId"),
                qMap.get("status"),
                qMap.get("sortBy"),
                qMap.get("sortDir")
            );
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", list, "total", list.size()));
        } else if ("POST".equalsIgnoreCase(method)) {
            Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            Map<String, Object> saved = importService.saveReceipt(body);
            HttpUtils.sendJson(ex, 201, Map.of("success", true, "data", saved));
        } else if ("PUT".equalsIgnoreCase(method) || "PATCH".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            body.put("id", id);
            Map<String, Object> saved = importService.saveReceipt(body);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", saved));
        } else if ("DELETE".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            importService.deleteReceipt(id);
            HttpUtils.sendJson(ex, 200, Map.of("success", true));
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}

