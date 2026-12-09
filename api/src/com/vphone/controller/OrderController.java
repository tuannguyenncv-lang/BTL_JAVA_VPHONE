package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.AuthService;
import com.vphone.service.CustomerService;
import com.vphone.service.OrderService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class OrderController {
    private final OrderService orderService = new OrderService();
    private final CustomerService customerService = new CustomerService();
    private final AuthService authService = new AuthService();

    public void handle(HttpExchange ex, String path, String method, Map<String, String> qMap) throws IOException, SQLException {
        if ("/api/orders/status".equals(path) && "GET".equalsIgnoreCase(method)) {
            String orderCode = qMap.get("orderCode");
            Map<String, Object> order = orderService.findByOrderCode(orderCode);
            if (order == null) {
                HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Không tìm thấy đơn hàng"));
                return;
            }
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", order));
            return;
        }
        if (path.startsWith("/api/orders/") && path.endsWith("/cancel") && "POST".equalsIgnoreCase(method)) {
            String custToken = HttpUtils.getCookieValue(ex, "customer_session");
            Map<String, Object> cust = customerService.getCustomerBySession(custToken);
            if (cust == null) {
                HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Vui lòng đăng nhập tài khoản khách hàng để hủy đơn."));
                return;
            }
            String id = path.substring("/api/orders/".length(), path.length() - "/cancel".length());
            Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            String reason = body != null && body.get("reason") != null ? body.get("reason").toString() : "";
            try {
                Map<String, Object> cancelled = orderService.cancelOrderByCustomer(id, cust, reason);
                HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", cancelled));
            } catch (SecurityException e) {
                HttpUtils.sendJson(ex, 403, Map.of("success", false, "error", e.getMessage()));
            } catch (IllegalArgumentException e) {
                HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", e.getMessage()));
            }
            return;
        }
        if ("GET".equalsIgnoreCase(method)) {
            List<Map<String, Object>> list = orderService.getOrders(qMap.get("q"), qMap.get("status"), qMap.get("sortBy"), qMap.get("sortDir"));
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", list, "total", list.size()));
        } else if ("POST".equalsIgnoreCase(method)) {
            String custToken = HttpUtils.getCookieValue(ex, "customer_session");
            Map<String, Object> cust = customerService.getCustomerBySession(custToken);
            boolean isAdmin = authService.verifySession(HttpUtils.getSessionToken(ex)) != null;
            if (cust == null && !isAdmin) {
                HttpUtils.sendJson(ex, 401, Map.of(
                    "success", false,
                    "error", "Vui lòng đăng nhập tài khoản khách hàng để đặt hàng."
                ));
                return;
            }
            Map<String, Object> o = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            if (o != null && cust != null) {
                o.put("customerId", cust.get("id"));
                customerService.syncOrderShippingToProfile(cust, o);
            }
            try {
                Map<String, Object> saved = orderService.saveOrder(o);
                HttpUtils.sendJson(ex, 201, Map.of("success", true, "data", saved));
            } catch (IllegalArgumentException e) {
                HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", e.getMessage()));
            }
        } else if ("PATCH".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            Map<String, Object> updates = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            updates.put("id", id);
            try {
                Map<String, Object> saved = orderService.saveOrder(updates);
                HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", saved));
            } catch (IllegalArgumentException e) {
                HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", e.getMessage()));
            }
        } else if ("DELETE".equalsIgnoreCase(method)) {
            HttpUtils.sendJson(ex, 403, Map.of("success", false, "error", "Không được phép xóa đơn hàng của người dùng."));
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}

