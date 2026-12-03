package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.dto.LoginRequest;
import com.vphone.dto.UserDto;
import com.vphone.service.AuthService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class AuthController {
    private final AuthService authService = new AuthService();

    public void handle(HttpExchange ex, String path, String method) throws IOException, SQLException {
        if ("/api/auth/login".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleLogin(ex);
        } else if ("/api/auth/logout".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleLogout(ex);
        } else if ("/api/auth/me".equals(path) && "GET".equalsIgnoreCase(method)) {
            handleMe(ex);
        } else {
            HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Endpoint không tồn tại"));
        }
    }

    private void handleLogin(HttpExchange ex) throws IOException, SQLException {
        String body = HttpUtils.readBody(ex);
        LoginRequest req = JsonUtils.fromJson(body, LoginRequest.class);
        String remoteIp = ex.getRemoteAddress().getAddress().getHostAddress();

        AuthService.LoginResult result = authService.login(req, remoteIp);
        if (!result.success) {
            HttpUtils.sendJson(ex, result.statusCode, Map.of("success", false, "error", result.error));
            return;
        }

        HttpUtils.setCookie(ex, "admin_session", result.token, 8 * 3600);
        HttpUtils.sendJson(ex, 200, Map.of(
            "success", true,
            "token", result.token,
            "user", result.user,
            "data", Map.of("user", result.user)
        ));
    }

    private void handleLogout(HttpExchange ex) throws IOException, SQLException {
        String token = HttpUtils.getSessionToken(ex);
        authService.logout(token);
        HttpUtils.clearCookie(ex, "admin_session");
        HttpUtils.sendJson(ex, 200, Map.of("success", true));
    }

    private void handleMe(HttpExchange ex) throws IOException, SQLException {
        String token = HttpUtils.getSessionToken(ex);
        if (token == null) {
            HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Chưa đăng nhập"));
            return;
        }

        UserDto user = authService.verifySession(token);
        if (user == null) {
            HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Phiên hết hạn"));
            return;
        }

        HttpUtils.sendJson(ex, 200, Map.of(
            "success", true,
            "user", user,
            "data", Map.of("user", user)
        ));
    }
}

