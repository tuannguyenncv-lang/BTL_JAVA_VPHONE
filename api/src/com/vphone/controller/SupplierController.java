package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.SupplierService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class SupplierController {
    private final SupplierService supplierService = new SupplierService();

    public void handle(HttpExchange ex, String path, String method, Map<String, String> qMap) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            List<Map<String, Object>> list = supplierService.getSuppliers(
                qMap.get("q"),
                qMap.get("status"),
                qMap.get("sortBy"),
                qMap.get("sortDir")
            );
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", list, "total", list.size()));
        } else if ("POST".equalsIgnoreCase(method)) {
            Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            Map<String, Object> saved = supplierService.saveSupplier(body);
            HttpUtils.sendJson(ex, 201, Map.of("success", true, "data", saved));
        } else if ("PUT".equalsIgnoreCase(method) || "PATCH".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            body.put("id", id);
            Map<String, Object> saved = supplierService.saveSupplier(body);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", saved));
        } else if ("DELETE".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            supplierService.deleteSupplier(id);
            HttpUtils.sendJson(ex, 200, Map.of("success", true));
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}

