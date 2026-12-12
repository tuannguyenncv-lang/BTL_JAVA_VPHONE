package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.ProductService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class ProductController {
    private final ProductService productService = new ProductService();

    public void handle(HttpExchange ex, String path, String method, Map<String, String> qMap) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            if (path.startsWith("/api/products/slug/")) {
                String slug = path.substring("/api/products/slug/".length());
                Map<String, Object> product = productService.getProductBySlug(slug);
                if (product == null) {
                    HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Không tìm thấy sản phẩm"));
                    return;
                }
                HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", product));
                return;
            }
            List<Map<String, Object>> list = productService.getProducts(
                qMap.get("q"),
                qMap.get("category"),
                qMap.get("status"),
                qMap.get("sortBy"),
                qMap.get("sortDir")
            );
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", list, "total", list.size()));
        } else if ("POST".equalsIgnoreCase(method)) {
            Map<String, Object> p = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            Map<String, Object> saved = productService.saveProduct(p);
            HttpUtils.sendJson(ex, 201, Map.of("success", true, "data", saved));
        } else if ("PUT".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            Map<String, Object> p = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            p.put("id", id);
            Map<String, Object> saved = productService.saveProduct(p);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", saved));
        } else if ("DELETE".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            try {
                productService.deleteProduct(id);
                HttpUtils.sendJson(ex, 200, Map.of("success", true));
            } catch (IllegalStateException e) {
                HttpUtils.sendJson(ex, 409, Map.of("success", false, "error", e.getMessage()));
            } catch (IllegalArgumentException e) {
                HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", e.getMessage()));
            }
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}
