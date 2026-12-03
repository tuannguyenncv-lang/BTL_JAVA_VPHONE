package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.SettingService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class SettingController {
    private final SettingService settingService = new SettingService();

    public void handle(HttpExchange ex, String method) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", settingService.getSettingAsMap("storeInfo")));
        } else if ("POST".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method)) {
            Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            settingService.setSetting("storeInfo", JsonUtils.toJson(body));
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", body));
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}

