package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.OrderService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Handles online payment configuration, real bank-transfer webhook callbacks (SePay / Casso / PayOS / generic),
 * and local test simulation.
 */
public class PaymentController {
    private static final Pattern ORDER_CODE_PATTERN = Pattern.compile("VP[-\\s]?\\d+", Pattern.CASE_INSENSITIVE);
    private final OrderService orderService = new OrderService();

    public void handle(HttpExchange ex, String path, String method) throws IOException, SQLException {
        if ("/api/payments/config".equals(path) && "GET".equalsIgnoreCase(method)) {
            handleGetConfig(ex);
        } else if ("/api/payments/webhook".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleWebhook(ex, true);
        } else if ("/api/payments/simulate".equals(path) && "POST".equalsIgnoreCase(method)) {
            handleWebhook(ex, false);
        } else {
            HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Endpoint thanh toán không tồn tại"));
        }
    }

    private void handleGetConfig(HttpExchange ex) throws IOException {
        String bankId = envOr("VPHONE_BANK_ID", "ICB");
        String bankName = envOr("VPHONE_BANK_NAME", "VietinBank");
        String accountNumber = envOr("VPHONE_BANK_ACCOUNT", "101877475673");
        String accountName = envOr("VPHONE_BANK_OWNER", "NGUYEN THE TUAN");
        boolean secretConfigured = System.getenv("PAYMENT_WEBHOOK_SECRET") != null
            && !System.getenv("PAYMENT_WEBHOOK_SECRET").isBlank();

        HttpUtils.sendJson(ex, 200, Map.of(
            "success", true,
            "data", Map.of(
                "bankId", bankId,
                "bankName", bankName,
                "accountNumber", accountNumber,
                "accountName", accountName,
                "webhookPath", "/api/payments/webhook",
                "webhookSecretConfigured", secretConfigured
            )
        ));
    }

    @SuppressWarnings("unchecked")
    private void handleWebhook(HttpExchange ex, boolean checkSecret) throws IOException, SQLException {
        if (checkSecret) {
            String expectedSecret = System.getenv("PAYMENT_WEBHOOK_SECRET");
            if (expectedSecret != null && !expectedSecret.isBlank()) {
                String authHeader = ex.getRequestHeaders().getFirst("Authorization");
                String xSecret = ex.getRequestHeaders().getFirst("X-Webhook-Secret");
                String secureToken = ex.getRequestHeaders().getFirst("secure-token"); // Casso
                boolean valid = expectedSecret.equals(xSecret)
                    || expectedSecret.equals(secureToken)
                    || ("Apikey " + expectedSecret).equalsIgnoreCase(authHeader)
                    || ("Bearer " + expectedSecret).equalsIgnoreCase(authHeader);
                if (!valid) {
                    HttpUtils.sendJson(ex, 401, Map.of("success", false, "error", "Webhook secret không hợp lệ"));
                    return;
                }
            }
        }

        String rawBody = HttpUtils.readBody(ex);
        Map<String, Object> body = JsonUtils.fromJson(rawBody, Map.class);
        if (body == null) {
            HttpUtils.sendJson(ex, 400, Map.of("success", false, "error", "Payload JSON không hợp lệ"));
            return;
        }

        // Support Casso array payload: { "data": [ { "description": "...", "amount": 100000, "tid": "..." } ] }
        if (body.get("data") instanceof List<?> dataList && !dataList.isEmpty() && dataList.get(0) instanceof Map) {
            int matchedCount = 0;
            for (Object itemObj : dataList) {
                if (itemObj instanceof Map) {
                    Map<String, Object> item = (Map<String, Object>) itemObj;
                    if (processSingleTransaction(item) != null) matchedCount++;
                }
            }
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "matchedCount", matchedCount));
            return;
        }

        // Support SePay / PayOS / Generic single transaction object
        Map<String, Object> matched = processSingleTransaction(body);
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

    private Map<String, Object> processSingleTransaction(Map<String, Object> tx) throws SQLException {
        // Ignore outgoing transfers if transferType is specified (SePay)
        Object transferType = tx.get("transferType");
        if (transferType != null && "out".equalsIgnoreCase(String.valueOf(transferType))) {
            return null;
        }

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
        if (candidateCode.isEmpty()) return null;

        Map<String, Object> order = orderService.findByOrderCode(candidateCode);
        if (order == null) return null;

        long txAmount = numVal(tx.get("transferAmount"));
        if (txAmount <= 0) txAmount = numVal(tx.get("amount"));
        long orderTotal = ((Number) order.get("totalAmount")).longValue();

        if (txAmount > 0 && txAmount < orderTotal) {
            return null;
        }

        String ref = strVal(tx.get("referenceCode"));
        if (ref.isEmpty()) ref = strVal(tx.get("transactionId"));
        if (ref.isEmpty()) ref = strVal(tx.get("tid"));
        if (ref.isEmpty() && tx.get("id") != null) ref = "TX-" + tx.get("id");
        if (ref.isEmpty()) ref = "BANK-" + System.currentTimeMillis();

        String orderId = (String) order.get("id");
        orderService.markOrderPaid(orderId, ref);
        return orderService.findByOrderCode((String) order.get("orderCode"));
    }

    private static String envOr(String key, String fallback) {
        String v = System.getenv(key);
        return (v != null && !v.isBlank()) ? v.trim() : fallback;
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

