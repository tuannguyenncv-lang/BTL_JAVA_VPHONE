package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.ArticleService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class ArticleController {
    private final ArticleService articleService = new ArticleService();

    public void handle(HttpExchange ex, String path, String method, Map<String, String> qMap) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            if (path.startsWith("/api/articles/slug/")) {
                String slug = path.substring("/api/articles/slug/".length());
                Map<String, Object> article = articleService.getArticleBySlug(slug);
                if (article == null) {
                    HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Không tìm thấy bài viết"));
                    return;
                }
                HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", article));
                return;
            }
            List<Map<String, Object>> list = articleService.getArticles(qMap.get("q"), qMap.get("sortBy"), qMap.get("sortDir"));
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", list, "total", list.size()));
        } else if ("POST".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method)) {
            Map<String, Object> a = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            if ("PUT".equalsIgnoreCase(method)) {
                a.put("id", path.substring(path.lastIndexOf('/') + 1));
            }
            Map<String, Object> saved = articleService.saveArticle(a);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", saved));
        } else if ("DELETE".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            articleService.deleteArticle(id);
            HttpUtils.sendJson(ex, 200, Map.of("success", true));
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}
