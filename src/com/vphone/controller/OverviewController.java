package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.OverviewService;
import com.vphone.util.HttpUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class OverviewController {
    private final OverviewService overviewService = new OverviewService();

    public void handle(HttpExchange ex, String method) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", overviewService.getOverviewStats()));
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}

