package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.ArticleService;
import com.vphone.service.BrandService;
import com.vphone.service.ProductService;
import com.vphone.service.SettingService;
import com.vphone.util.HttpUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;

public class PublicStorefrontController {
    private final SettingService settingService = new SettingService();
    private final BrandService brandService = new BrandService();
    private final ProductService productService = new ProductService();
    private final ArticleService articleService = new ArticleService();

    public void handle(HttpExchange ex, String method) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            Map<String, Object> data = new HashMap<>();
            data.put("hero", settingService.getSettingAsMap("hero"));
            data.put("videoShowcase", settingService.getSettingAsMap("videoShowcase"));
            data.put("storeInfo", settingService.getSettingAsMap("storeInfo"));
            data.put("brands", brandService.getBrands().stream().filter(b -> Boolean.TRUE.equals(b.get("isVisible"))).toList());
            data.put("products", productService.getProducts(null, null, "visible", "createdAt", "desc"));
            data.put("articles", articleService.getArticles(null, "publishedAt", "desc").stream().filter(a -> Boolean.TRUE.equals(a.get("isVisible"))).toList());

            HttpUtils.sendJson(ex, 200, data);
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}

