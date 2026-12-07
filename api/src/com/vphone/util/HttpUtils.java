package com.vphone.util;

import com.sun.net.httpserver.HttpExchange;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

public class HttpUtils {

    public static void addCorsHeaders(HttpExchange ex) {
        String origin = ex.getRequestHeaders().getFirst("Origin");
        if (origin != null && !origin.isBlank()) {
            ex.getResponseHeaders().set("Access-Control-Allow-Origin", origin);
        } else {
            ex.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        }
        ex.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
        ex.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With, Cookie");
        ex.getResponseHeaders().set("Access-Control-Allow-Credentials", "true");
        ex.getResponseHeaders().set("Vary", "Origin");
    }

    public static void sendJson(HttpExchange ex, int statusCode, Object data) throws IOException {
        addCorsHeaders(ex);
        String json = JsonUtils.toJson(data);
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        if ("HEAD".equalsIgnoreCase(ex.getRequestMethod())) {
            ex.sendResponseHeaders(statusCode, -1);
            return;
        }
        ex.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    public static String readBody(HttpExchange ex) throws IOException {
        try (InputStream is = ex.getRequestBody()) {
            return new String(is.readAllBytes(), StandardCharsets.UTF_8);
        }
    }

    public static Map<String, String> parseQuery(URI uri) {
        Map<String, String> map = new HashMap<>();
        String rawQuery = uri.getRawQuery();
        if (rawQuery == null || rawQuery.isEmpty()) return map;

        String[] pairs = rawQuery.split("&");
        for (String pair : pairs) {
            int idx = pair.indexOf("=");
            if (idx > 0) {
                String key = URLDecoder.decode(pair.substring(0, idx), StandardCharsets.UTF_8);
                String val = URLDecoder.decode(pair.substring(idx + 1), StandardCharsets.UTF_8);
                map.put(key, val);
            } else if (!pair.isEmpty()) {
                map.put(URLDecoder.decode(pair, StandardCharsets.UTF_8), "");
            }
        }
        return map;
    }

    public static String getCookieValue(HttpExchange ex, String cookieName) {
        String cookie = ex.getRequestHeaders().getFirst("Cookie");
        if (cookie != null) {
            for (String part : cookie.split(";")) {
                int idx = part.indexOf('=');
                if (idx > 0) {
                    String k = part.substring(0, idx).trim();
                    String v = part.substring(idx + 1).trim();
                    if (cookieName.equals(k)) {
                        return v;
                    }
                }
            }
        }
        return null;
    }

    public static String getSessionToken(HttpExchange ex) {
        String token = getCookieValue(ex, "admin_session");
        if (token != null) return token;
        String auth = ex.getRequestHeaders().getFirst("Authorization");
        if (auth != null && auth.startsWith("Bearer ")) {
            return auth.substring(7);
        }
        return null;
    }

    public static void setCookie(HttpExchange ex, String name, String value, int maxAge) {
        String cookie = String.format("%s=%s; Path=/; HttpOnly; SameSite=Lax; Max-Age=%d", name, value, maxAge);
        ex.getResponseHeaders().add("Set-Cookie", cookie);
    }

    public static void clearCookie(HttpExchange ex, String name) {
        String cookie = String.format("%s=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0", name);
        ex.getResponseHeaders().add("Set-Cookie", cookie);
    }
}

