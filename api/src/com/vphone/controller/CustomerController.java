package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.CustomerService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class CustomerController {
    private static final int COOKIE_MAX_AGE = 30 * 24 * 3600;
    private final CustomerService customerService = new CustomerService();

    public void handle(HttpExchange ex, String path, String method) throws IOException, SQLException {
        if ("/api/customer/register".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleRegister(ex);
        } else if ("/api/customer/login".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleLogin(ex);
        } else if ("/api/customer/logout".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleLogout(ex);
        } else if ("/api/customer/me".equals(path) && "GET".equalsIgnoreCase(method)) {
            handleMe(ex);
        } else if ("/api/customer/profile".equals(path) && ("PUT".equalsIgnoreCase(method) || "PATCH".equalsIgnoreCase(method) || "POST".equalsIgnoreCase(method))) {
            handleUpdateProfile(ex);
        } else if ("/api/customer/orders".equals(path) && "GET".equalsIgnoreCase(method)) {
            handleGetOrders(ex);
        } else if ("/api/customer/forgot-password/request".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleForgotRequest(ex);
        } else if ("/api/customer/forgot-password/reset".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleForgotReset(ex);
        } else {
            HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Endpoint không tồn tại"));
        }
    }

    @SuppressWarnings("unchecked")
    private void handleRegister(HttpExchange ex) throws IOException, SQLException {
        Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
        CustomerService.AuthResult res = customerService.register(body);
        if (!res.success) {
            HttpUtils.sendJson(ex, res.statusCode, Map.of("success", false, "error", res.error));
            return;
        }
        HttpUtils.setCookie(ex, "customer_session", res.token, COOKIE_MAX_AGE);
        HttpUtils.sendJson(ex, 201, Map.of("success", true, "data", res.customer));
    }

    @SuppressWarnings("unchecked")
    private void handleLogin(HttpExchange ex) throws IOException, SQLException {
        Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
        CustomerService.AuthResult res = customerService.login(body);
        if (!res.success) {
            HttpUtils.sendJson(ex, res.statusCode, Map.of("success", false, "error", res.error));
            return;
        }
        HttpUtils.setCookie(ex, "customer_session", res.token, COOKIE_MAX_AGE);
        HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", res.customer));
    }

    private void handleLogout(HttpExchange ex) throws IOException, SQLException {
        String token = HttpUtils.getCookieValue(ex, "customer_session");
        customerService.logout(token);
        HttpUtils.clearCookie(ex, "customer_session");
        HttpUtils.sendJson(ex, 200, Map.of("success", true));
    }

    private void handleMe(HttpExchange ex) throws IOException, SQLException {
        String token = HttpUtils.getCookieValue(ex, "customer_session");
        Map<String, Object> customer = customerService.getCustomerBySession(token);
        Map<String, Object> resp = new HashMap<>();
        resp.put("success", true);
        resp.put("authenticated", customer != null);
        resp.put("data", customer);
        HttpUtils.sendJson(ex, 200, resp);
    }

    @SuppressWarnings("unchecked")
    private void handleUpdateProfile(HttpExchange ex) throws IOException, SQLException {
        String token = HttpUtils.getCookieValue(ex, "customer_session");
        Map<String, Object> customer = customerService.getCustomerBySession(token);
        if (customer == null) {
            HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Vui lòng đăng nhập để cập nhật thông tin."));
            return;
        }
        Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
        CustomerService.AuthResult res = customerService.updateProfile(String.valueOf(customer.get("id")), body);
        if (!res.success) {
            HttpUtils.sendJson(ex, res.statusCode, Map.of("success", false, "error", res.error));
            return;
        }
        HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", res.customer));
    }

    private void handleGetOrders(HttpExchange ex) throws IOException, SQLException {
        String token = HttpUtils.getCookieValue(ex, "customer_session");
        Map<String, Object> customer = customerService.getCustomerBySession(token);
        if (customer == null) {
            HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Vui lòng đăng nhập để xem đơn hàng."));
            return;
        }
        List<Map<String, Object>> orders = customerService.getOrdersForCustomer(customer);
        HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", orders, "total", orders.size()));
    }

    @SuppressWarnings("unchecked")
    private void handleForgotRequest(HttpExchange ex) throws IOException, SQLException {
        try {
            Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            String identifier = body == null ? "" : String.valueOf(body.getOrDefault("identifier", ""));
            Map<String, Object> data = customerService.requestPasswordReset(identifier);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", data));
        } catch (IllegalArgumentException err) {
            HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", err.getMessage()));
        }
    }

    @SuppressWarnings("unchecked")
    private void handleForgotReset(HttpExchange ex) throws IOException, SQLException {
        try {
            Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            String identifier = body == null ? "" : String.valueOf(body.getOrDefault("identifier", ""));
            String code = body == null ? "" : String.valueOf(body.getOrDefault("code", ""));
            String newPassword = body == null ? "" : String.valueOf(body.getOrDefault("newPassword", ""));
            customerService.resetPassword(identifier, code, newPassword);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "message", "Đặt lại mật khẩu thành công."));
        } catch (IllegalArgumentException err) {
            HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", err.getMessage()));
        }
    }
}

