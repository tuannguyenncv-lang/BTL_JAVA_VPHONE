package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.BrandService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class BrandController {
    private final BrandService brandService = new BrandService();

    public void handle(HttpExchange ex, String path, String method) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", brandService.getBrands()));
        } else if ("POST".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method)) {
            Map<String, Object> b = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            if ("PUT".equalsIgnoreCase(method)) {
                b.put("id", path.substring(path.lastIndexOf('/') + 1));
            }
            Map<String, Object> saved = brandService.saveBrand(b);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", saved));
        } else if ("DELETE".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            brandService.deleteBrand(id);
            HttpUtils.sendJson(ex, 200, Map.of("success", true));
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}

