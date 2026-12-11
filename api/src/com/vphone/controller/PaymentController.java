package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.config.DatabaseConfig;
import com.vphone.service.OrderService;
import com.vphone.service.SettingService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * Handles online payment configuration (default ACB VietQR),
 * real bank-transfer webhook callbacks (SePay / Casso / payOS / generic),
 * webhook logs, and local test simulation.
 */
public class PaymentController {
    private static final Pattern ORDER_CODE_PATTERN = Pattern.compile("VP[-\\s]?\\d+", Pattern.CASE_INSENSITIVE);
    private final OrderService orderService = new OrderService();
    private final SettingService settingService = new SettingService();

    public void handle(HttpExchange ex, String path, String method) throws IOException, SQLException {
        if ("/api/payments/config".equals(path) && "GET".equalsIgnoreCase(method)) {
            handleGetPublicConfig(ex);
        } else if ("/api/payments/admin-config".equals(path) && "GET".equalsIgnoreCase(method)) {
            handleGetAdminConfig(ex);
        } else if ("/api/payments/admin-config".equals(path) && ("POST".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method))) {
            handleSaveAdminConfig(ex);
        } else if ("/api/payments/webhook".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleWebhook(ex, true);
        } else if ("/api/payments/simulate".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleWebhook(ex, false);
        } else {
            HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Endpoint thanh toán không tồn tại"));
        }
    }

    private Map<String, Object> resolvePaymentConfig() throws SQLException {
        Map<String, Object> saved = settingService.getSettingAsMap("paymentConfig");
        if (saved == null) saved = new HashMap<>();

        String bankId = firstNonBlank(strVal(saved.get("bankId")), System.getenv("VPHONE_BANK_ID"), "ACB");
        String bankName = firstNonBlank(strVal(saved.get("bankName")), System.getenv("VPHONE_BANK_NAME"), "Ngân hàng TMCP Á Châu (ACB)");
        String accountNumber = firstNonBlank(strVal(saved.get("accountNumber")), System.getenv("VPHONE_BANK_ACCOUNT"), "");
        String accountName = firstNonBlank(strVal(saved.get("accountName")), System.getenv("VPHONE_BANK_OWNER"), "CONG TY VPHONE BOUTIQUE");
        String provider = firstNonBlank(strVal(saved.get("provider")), System.getenv("PAYMENT_PROVIDER"), "sepay");
        String transferPrefix = firstNonBlank(strVal(saved.get("transferPrefix")), "VPHONE");
        String webhookSecret = firstNonBlank(strVal(saved.get("webhookSecret")), System.getenv("PAYMENT_WEBHOOK_SECRET"), "");
        String payosChecksumKey = firstNonBlank(strVal(saved.get("payosChecksumKey")), System.getenv("PAYOS_CHECKSUM_KEY"), "");

        Map<String, Object> cfg = new HashMap<>();
        cfg.put("bankId", bankId);
        cfg.put("bankName", bankName);
        cfg.put("accountNumber", accountNumber);
        cfg.put("accountName", accountName);
        cfg.put("provider", provider);
        cfg.put("transferPrefix", transferPrefix);
        cfg.put("webhookSecret", webhookSecret);
        cfg.put("payosChecksumKey", payosChecksumKey);
        cfg.put("webhookPath", "/api/payments/webhook");
        cfg.put("webhookSecretConfigured", !webhookSecret.isBlank() || !payosChecksumKey.isBlank());
        cfg.put("isAccountConfigured", !accountNumber.isBlank());
        return cfg;
    }

    private void handleGetPublicConfig(HttpExchange ex) throws IOException, SQLException {
        Map<String, Object> cfg = resolvePaymentConfig();
        Map<String, Object> safe = new HashMap<>();
        safe.put("bankId", cfg.get("bankId"));
        safe.put("bankName", cfg.get("bankName"));
        safe.put("accountNumber", cfg.get("accountNumber"));
        safe.put("accountName", cfg.get("accountName"));
        safe.put("provider", cfg.get("provider"));
        safe.put("transferPrefix", cfg.get("transferPrefix"));
        safe.put("webhookPath", cfg.get("webhookPath"));
        safe.put("webhookSecretConfigured", cfg.get("webhookSecretConfigured"));
        safe.put("isAccountConfigured", cfg.get("isAccountConfigured"));

        HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", safe));
    }

    private void handleGetAdminConfig(HttpExchange ex) throws IOException, SQLException {
        Map<String, Object> cfg = resolvePaymentConfig();
        List<Map<String, Object>> logs = getRecentWebhookLogs();
        HttpUtils.sendJson(ex, 200, Map.of(
            "success", true,
            "data", cfg,
            "logs", logs
        ));
    }

    @SuppressWarnings("unchecked")
    private void handleSaveAdminConfig(HttpExchange ex) throws IOException, SQLException {
        Map<String, Object> body = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
        if (body == null) {
            HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", "Dữ liệu không hợp lệ"));
            return;
        }
        settingService.setSetting("paymentConfig", JsonUtils.toJson(body));
        Map<String, Object> updated = resolvePaymentConfig();
        HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", updated));
    }

    @SuppressWarnings("unchecked")
    private void handleWebhook(HttpExchange ex, boolean checkSecret) throws IOException, SQLException {
        Map<String, Object> cfg = resolvePaymentConfig();
        String expectedSecret = strVal(cfg.get("webhookSecret"));
        String payosChecksumKey = strVal(cfg.get("payosChecksumKey"));

        String rawBody = HttpUtils.readBody(ex);
        Map<String, Object> body = JsonUtils.fromJson(rawBody, Map.class);
        if (body == null) {
            HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", "Payload JSON không hợp lệ"));
            return;
        }

        if (checkSecret) {
            boolean hasPayosSig = body.containsKey("signature") && !payosChecksumKey.isBlank() && body.get("data") instanceof Map;
            if (hasPayosSig) {
                String sig = strVal(body.get("signature"));
                if (!verifyPayosSignature((Map<String, Object>) body.get("data"), payosChecksumKey, sig)) {
                    logWebhook("UNAUTHORIZED", "INVALID_PAYOS_SIG", "Chữ ký payOS không hợp lệ");
                    HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Chữ ký payOS không hợp lệ"));
                    return;
                }
            } else if (!expectedSecret.isBlank()) {
                String authHeader = ex.getRequestHeaders().getFirst("Authorization");
                String xSecret = ex.getRequestHeaders().getFirst("X-Webhook-Secret");
                String secureToken = ex.getRequestHeaders().getFirst("secure-token"); // Casso
                boolean valid = expectedSecret.equals(xSecret)
                    || expectedSecret.equals(secureToken)
                    || ("Apikey " + expectedSecret).equalsIgnoreCase(authHeader)
                    || ("Bearer " + expectedSecret).equalsIgnoreCase(authHeader);
                if (!valid) {
                    logWebhook("UNAUTHORIZED", "INVALID_SECRET", "Webhook secret không hợp lệ");
                    HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Webhook secret không hợp lệ"));
                    return;
                }
            }
        }

        // 1. Support Casso array payload: { "data": [ { "description": "...", "amount": 100000, "tid": "..." } ] }
        if (body.get("data") instanceof List<?> dataList && !dataList.isEmpty() && dataList.get(0) instanceof Map) {
            int matchedCount = 0;
            for (Object itemObj : dataList) {
                if (itemObj instanceof Map) {
                    Map<String, Object> item = (Map<String, Object>) itemObj;
                    if (processSingleTransaction(item, checkSecret ? "CASSO" : "SIMULATE") != null) matchedCount++;
                }
            }
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "matchedCount", matchedCount));
            return;
        }

        // 2. Support payOS / Casso V2 single object inside "data": { "code": "00", "data": { ... } }
        Map<String, Object> txObject = body;
        if (body.get("data") instanceof Map<?, ?> nested) {
            txObject = (Map<String, Object>) nested;
        }

        // 3. Support SePay / Generic single transaction object
        Map<String, Object> matched = processSingleTransaction(txObject, checkSecret ? strVal(cfg.get("provider")).toUpperCase() : "SIMULATE");
        if (matched == null) {
            HttpUtils.sendJson(ex, 200, Map.of(
                "success", true,
                "matched", false,
                "message", "Không tìm thấy đơn hàng phù hợp hoặc số tiền chưa đủ"
            ));
            return;
        }

        HttpUtils.sendJson(ex, 200, Map.of(
            "success", true,
            "matched", true,
            "data", matched
        ));
    }

    private Map<String, Object> processSingleTransaction(Map<String, Object> tx, String sourceTag) throws SQLException {
        // Ignore outgoing transfers if transferType is specified (SePay)
        Object transferType = tx.get("transferType");
        if (transferType != null && "out".equalsIgnoreCase(String.valueOf(transferType))) {
            return null;
        }

        String gateway = strVal(tx.get("gateway"));
        String explicitCode = strVal(tx.get("orderCode"));
        String content = strVal(tx.get("content"));
        if (content.isEmpty()) content = strVal(tx.get("description"));
        if (content.isEmpty()) content = strVal(tx.get("addInfo"));

        String candidateCode = explicitCode;
        if (candidateCode.isEmpty() && !content.isEmpty()) {
            Matcher m = ORDER_CODE_PATTERN.matcher(content);
            if (m.find()) {
                candidateCode = m.group().replaceAll("\\s+", "");
            }
        }
        if (candidateCode.isEmpty()) {
            logWebhook("IGNORED", sourceTag, "Không tìm thấy mã đơn (VP-xxxx) trong nội dung: " + content);
            return null;
        }

        Map<String, Object> order = orderService.findByOrderCode(candidateCode);
        if (order == null && candidateCode.matches("\\d+")) {
            order = orderService.findByOrderCode("VP-" + candidateCode);
        }
        if (order == null) {
            logWebhook("IGNORED", candidateCode, "Không tìm thấy đơn hàng " + candidateCode + " (" + sourceTag + ")");
            return null;
        }

        long txAmount = numVal(tx.get("transferAmount"));
        if (txAmount <= 0) txAmount = numVal(tx.get("amount"));
        long orderTotal = ((Number) order.get("totalAmount")).longValue();

        if (txAmount > 0 && txAmount < orderTotal) {
            logWebhook("UNDERPAID", String.valueOf(order.get("orderCode")), "Nhận " + txAmount + "đ < tổng đơn " + orderTotal + "đ");
            return null;
        }

        String ref = strVal(tx.get("referenceCode"));
        if (ref.isEmpty()) ref = strVal(tx.get("transactionId"));
        if (ref.isEmpty()) ref = strVal(tx.get("reference"));
        if (ref.isEmpty()) ref = strVal(tx.get("tid"));
        if (ref.isEmpty() && tx.get("id") != null) ref = "TX-" + tx.get("id");
        if (ref.isEmpty()) ref = (gateway.isEmpty() ? "ACB" : gateway.toUpperCase()) + "-" + System.currentTimeMillis();

        String orderId = (String) order.get("id");
        orderService.markOrderPaid(orderId, ref);
        String matchedCode = String.valueOf(order.get("orderCode"));
        logWebhook("PAID", matchedCode, (gateway.isEmpty() ? sourceTag : gateway) + " · +" + txAmount + "đ · Ref: " + ref);
        return orderService.findByOrderCode(matchedCode);
    }

    private boolean verifyPayosSignature(Map<String, Object> data, String checksumKey, String providedSig) {
        if (providedSig == null || providedSig.isBlank()) return false;
        try {
            TreeMap<String, String> sorted = new TreeMap<>();
            for (Map.Entry<String, Object> e : data.entrySet()) {
                Object v = e.getValue();
                sorted.put(e.getKey(), v == null ? "" : String.valueOf(v));
            }
            StringBuilder sb = new StringBuilder();
            for (Map.Entry<String, String> e : sorted.entrySet()) {
                if (sb.length() > 0) sb.append("&");
                sb.append(e.getKey()).append("=").append(e.getValue());
            }
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(checksumKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(sb.toString().getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : hash) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString().equalsIgnoreCase(providedSig.trim());
        } catch (Exception e) {
            return false;
        }
    }

    private void logWebhook(String action, String targetId, String details) {
        try {
            Connection c = DatabaseConfig.getConnection();
            String sql = "INSERT INTO nhat_ky (ma, nguoi_thuc_hien, hanh_dong, loai_doi_tuong, ma_doi_tuong, chi_tiet, ngay_tao) VALUES (?, ?, ?, ?, ?, ?, ?)";
            try (PreparedStatement ps = c.prepareStatement(sql)) {
                ps.setString(1, "wh-" + System.currentTimeMillis() + "-" + (int) (Math.random() * 1000));
                ps.setString(2, "PAYMENT_GATEWAY");
                ps.setString(3, action);
                ps.setString(4, "PAYMENT_WEBHOOK");
                ps.setString(5, targetId);
                ps.setString(6, details);
                ps.setString(7, Instant.now().toString());
                ps.executeUpdate();
            }
        } catch (SQLException ignored) {}
    }

    private List<Map<String, Object>> getRecentWebhookLogs() {
        List<Map<String, Object>> list = new ArrayList<>();
        try {
            Connection c = DatabaseConfig.getConnection();
            String sql = "SELECT ma, hanh_dong, ma_doi_tuong, chi_tiet, ngay_tao FROM nhat_ky WHERE loai_doi_tuong = 'PAYMENT_WEBHOOK' ORDER BY ngay_tao DESC" + com.vphone.config.DatabaseConfig.limitClause(15);
            try (PreparedStatement ps = c.prepareStatement(sql);
                 ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new HashMap<>();
                    row.put("id", rs.getString("ma"));
                    row.put("action", rs.getString("hanh_dong"));
                    row.put("targetId", rs.getString("ma_doi_tuong"));
                    row.put("details", rs.getString("chi_tiet"));
                    row.put("createdAt", rs.getString("ngay_tao"));
                    list.add(row);
                }
            }
        } catch (SQLException ignored) {
            return Collections.emptyList();
        }
        return list;
    }

    private static String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) return v.trim();
        }
        return "";
    }

    private static String strVal(Object o) {
        return o == null ? "" : String.valueOf(o).trim();
    }

    private static long numVal(Object o) {
        if (o instanceof Number n) return n.longValue();
        if (o == null) return 0L;
        try {
            return Long.parseLong(String.valueOf(o).replaceAll("[^0-9-]", ""));
        } catch (NumberFormatException e) {
            return 0L;
        }
    }
}
