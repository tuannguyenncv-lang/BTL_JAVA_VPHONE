package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.AuthService;
import com.vphone.service.CustomerService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class AdminCustomerController {
    private final AuthService authService = new AuthService();
    private final CustomerService customerService = new CustomerService();

    public void handle(HttpExchange ex, String path, String method, Map<String, String> qMap)
        throws IOException, SQLException {
        if (authService.verifySession(HttpUtils.getSessionToken(ex)) == null) {
            HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Yêu cầu quyền quản trị viên."));
            return;
        }

        if ("/api/admin/customers".equals(path)) {
            if ("GET".equalsIgnoreCase(method)) {
                List<Map<String, Object>> list = customerService.listCustomers(qMap.get("search"));
                HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", list, "total", list.size()));
                return;
            }
            if ("POST".equalsIgnoreCase(method)) {
                @SuppressWarnings("unchecked")
                Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
                CustomerService.AuthResult res = customerService.createByAdmin(body);
                if (!res.success) {
                    HttpUtils.sendJson(ex, res.statusCode, Map.of("success", false, "error", res.error));
                    return;
                }
                HttpUtils.sendJson(ex, 201, Map.of("success", true, "data", res.customer));
                return;
            }
        }

        if (path.startsWith("/api/admin/customers/")) {
            String id = path.substring("/api/admin/customers/".length());
            if ("PUT".equalsIgnoreCase(method) || "PATCH".equalsIgnoreCase(method)) {
                @SuppressWarnings("unchecked")
                Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
                CustomerService.AuthResult res = customerService.updateByAdmin(id, body);
                if (!res.success) {
                    HttpUtils.sendJson(ex, res.statusCode, Map.of("success", false, "error", res.error));
                    return;
                }
                HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", res.customer));
                return;
            }
            if ("DELETE".equalsIgnoreCase(method)) {
                boolean deleted = customerService.deleteByAdmin(id);
                if (!deleted) {
                    HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Không tìm thấy người dùng."));
                    return;
                }
                HttpUtils.sendJson(ex, 200, Map.of("success", true));
                return;
            }
        }

        HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Endpoint không tồn tại"));
    }
}

