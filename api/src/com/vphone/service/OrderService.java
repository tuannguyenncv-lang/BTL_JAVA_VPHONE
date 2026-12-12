package com.vphone.service;

import com.vphone.dao.OrderDao;
import com.vphone.dao.ProductDao;
import java.sql.SQLException;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class OrderService {
    private final OrderDao orderDao = new OrderDao();
    private final ProductDao productDao = new ProductDao();

    public List<Map<String, Object>> getOrders(String q, String status, String sortBy, String sortDir) throws SQLException {
        return orderDao.findOrders(q, status, sortBy, sortDir);
    }

    public Map<String, Object> findByOrderCode(String orderCode) throws SQLException {
        return orderDao.findByOrderCode(orderCode);
    }

    private static int statusRank(String status) {
        if (status == null) return -1;
        return switch (status) {
            case "Chờ xác nhận" -> 0;
            case "Đã xác nhận" -> 1;
            case "Đang giao 2H" -> 2;
            case "Hoàn tất" -> 3;
            case "Đã hủy" -> 99;
            default -> -1;
        };
    }

    private static String strVal(Object val) {
        return val == null ? "" : val.toString().trim();
    }

    public Map<String, Object> saveOrder(Map<String, Object> order) throws SQLException {
        String id = strVal(order.get("id"));
        Map<String, Object> existing = id.isEmpty() ? null : orderDao.findById(id);

        boolean isCreate = (existing == null);
        boolean shouldRestoreOnCancel = false;
        String createStatus = null;

        if (isCreate) {
            if (id.isEmpty()) {
                order.put("id", "ord-" + System.currentTimeMillis());
            }
            if (strVal(order.get("orderCode")).isEmpty()) {
                order.put("orderCode", "VP-" + (System.currentTimeMillis() % 1000000));
            }
            if (strVal(order.get("status")).isEmpty()) {
                order.put("status", "Chờ xác nhận");
            }
            if (strVal(order.get("paymentStatus")).isEmpty()) {
                order.put("paymentStatus", "UNPAID");
            }
            String newStatus = strVal(order.get("status"));
            createStatus = newStatus;
            String newPayment = strVal(order.get("paymentStatus")).toUpperCase();
            order.put("paymentStatus", newPayment);
            if (statusRank(newStatus) < 0) {
                throw new IllegalArgumentException("Trạng thái đơn hàng không hợp lệ: " + newStatus);
            }
            if (!"UNPAID".equals(newPayment) && !"PAID".equals(newPayment)) {
                throw new IllegalArgumentException("Trạng thái thanh toán không hợp lệ: " + newPayment);
            }
            if ("Hoàn tất".equals(newStatus) && !"PAID".equals(newPayment)) {
                throw new IllegalArgumentException("Đơn hàng phải được thanh toán (PAID) trước khi Hoàn tất.");
            }
            validateItemsStock(order.get("items"));
        } else {
            String[] preserveKeys = {
                "orderCode", "customerId", "customerName", "customerPhone",
                "customerAddress", "note", "items", "totalAmount",
                "paymentMethod", "paymentStatus", "status", "createdAt"
            };
            for (String k : preserveKeys) {
                if (!order.containsKey(k) || order.get(k) == null) {
                    if (existing.get(k) != null) {
                        order.put(k, existing.get(k));
                    }
                }
            }

            String oldStatus = strVal(existing.get("status"));
            if (oldStatus.isEmpty()) oldStatus = "Chờ xác nhận";
            String newStatus = strVal(order.get("status"));
            if (newStatus.isEmpty()) newStatus = oldStatus;
            order.put("status", newStatus);

            String oldPayment = strVal(existing.get("paymentStatus")).toUpperCase();
            if (oldPayment.isEmpty()) oldPayment = "UNPAID";
            String newPayment = strVal(order.get("paymentStatus")).toUpperCase();
            if (newPayment.isEmpty()) newPayment = oldPayment;
            order.put("paymentStatus", newPayment);

            int oldRank = statusRank(oldStatus);
            int newRank = statusRank(newStatus);
            if (newRank < 0) {
                throw new IllegalArgumentException("Trạng thái đơn hàng không hợp lệ: " + newStatus);
            }
            if (!"UNPAID".equals(newPayment) && !"PAID".equals(newPayment)) {
                throw new IllegalArgumentException("Trạng thái thanh toán không hợp lệ: " + newPayment);
            }

            if ("Hoàn tất".equals(oldStatus) && !"Hoàn tất".equals(newStatus)) {
                throw new IllegalArgumentException("Đơn hàng đã hoàn tất không thể hủy hoặc chuyển sang trạng thái khác.");
            }
            if ("Đã hủy".equals(oldStatus) && !"Đã hủy".equals(newStatus)) {
                throw new IllegalArgumentException("Đơn hàng đã hủy không thể chuyển sang trạng thái khác.");
            }
            if (!"Đã hủy".equals(newStatus) && oldRank >= 0 && newRank < oldRank) {
                throw new IllegalArgumentException("Không được chỉnh lùi trạng thái đơn hàng từ '" + oldStatus + "' về '" + newStatus + "'.");
            }
            if ("PAID".equals(oldPayment) && !"PAID".equals(newPayment)) {
                throw new IllegalArgumentException("Không thể hoàn tác trạng thái đã thanh toán về chưa thanh toán.");
            }
            if ("Hoàn tất".equals(newStatus) && !"PAID".equals(newPayment)) {
                throw new IllegalArgumentException("Đơn hàng Ship COD / chưa thanh toán phải xác nhận đã thanh toán trước khi Hoàn tất.");
            }
            shouldRestoreOnCancel = !"Đã hủy".equals(oldStatus) && "Đã hủy".equals(newStatus);
        }

        orderDao.saveOrder(order);
        if (isCreate && !"Đã hủy".equals(createStatus)) {
            applyStockDelta(order.get("items"), -1);
        } else if (shouldRestoreOnCancel) {
            applyStockDelta(existing.get("items"), 1);
        }
        return order;
    }

    private void applyStockDelta(Object itemsObj, int sign) throws SQLException {
        if (!(itemsObj instanceof List<?> itemsList) || itemsList.isEmpty()) {
            return;
        }
        Map<String, Integer> qtyByProduct = new HashMap<>();
        for (Object entry : itemsList) {
            if (!(entry instanceof Map<?, ?> item)) continue;
            String pid = strVal(item.get("productId"));
            if (pid.isEmpty()) continue;
            int qty = item.get("quantity") instanceof Number num ? num.intValue() : 1;
            if (qty > 0) {
                qtyByProduct.merge(pid, qty, Integer::sum);
            }
        }
        for (Map.Entry<String, Integer> e : qtyByProduct.entrySet()) {
            productDao.adjustStockAndCost(e.getKey(), sign * e.getValue(), null, null, null);
        }
    }

    private void validateItemsStock(Object itemsObj) throws SQLException {
        if (!(itemsObj instanceof List<?> itemsList) || itemsList.isEmpty()) {
            return;
        }
        Map<String, Integer> requestedByProduct = new HashMap<>();
        Map<String, String> namesByProduct = new HashMap<>();
        for (Object entry : itemsList) {
            if (!(entry instanceof Map<?, ?> item)) continue;
            String pid = strVal(item.get("productId"));
            if (pid.isEmpty()) continue;
            int qty = 1;
            Object qObj = item.get("quantity");
            if (qObj instanceof Number num) {
                qty = num.intValue();
            }
            if (qty <= 0) {
                throw new IllegalArgumentException("Số lượng sản phẩm phải lớn hơn 0.");
            }
            requestedByProduct.merge(pid, qty, Integer::sum);
            String name = strVal(item.get("name"));
            if (!name.isEmpty()) {
                namesByProduct.putIfAbsent(pid, name);
            }
        }
        for (Map.Entry<String, Integer> e : requestedByProduct.entrySet()) {
            Map<String, Object> prod = productDao.findBySlugOrId(e.getKey());
            if (prod == null) continue;
            boolean inStock = Boolean.TRUE.equals(prod.get("inStock"));
            int stockQty = prod.get("stockQuantity") instanceof Number n ? n.intValue() : (inStock ? 10 : 0);
            if (!inStock || stockQty <= 0) {
                String pName = namesByProduct.getOrDefault(e.getKey(), strVal(prod.get("name")));
                throw new IllegalArgumentException("Sản phẩm \"" + pName + "\" hiện đã hết hàng.");
            }
            if (e.getValue() > stockQty) {
                String pName = namesByProduct.getOrDefault(e.getKey(), strVal(prod.get("name")));
                throw new IllegalArgumentException(
                    "Số lượng \"" + pName + "\" không được vượt quá số lượng tồn kho (còn " + stockQty + " sản phẩm)."
                );
            }
        }
    }

    public Map<String, Object> cancelOrderByCustomer(String orderId, Map<String, Object> customer, String reason) throws SQLException {
        if (orderId == null || orderId.isBlank()) {
            throw new IllegalArgumentException("Mã đơn hàng không hợp lệ.");
        }
        Map<String, Object> existing = orderDao.findById(orderId.trim());
        if (existing == null) {
            throw new IllegalArgumentException("Không tìm thấy đơn hàng.");
        }
        String custId = strVal(customer.get("id"));
        String custPhone = strVal(customer.get("phone")).replaceAll("\\s+", "");
        String ordCustId = strVal(existing.get("customerId"));
        String ordPhone = strVal(existing.get("customerPhone")).replaceAll("\\s+", "");
        boolean isOwner = (!custId.isEmpty() && custId.equals(ordCustId))
            || (!custPhone.isEmpty() && custPhone.equals(ordPhone));
        if (!isOwner) {
            throw new SecurityException("Bạn không có quyền hủy đơn hàng này.");
        }
        String cleanReason = reason == null ? "" : reason.trim();
        if (cleanReason.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn lý do hủy đơn hàng.");
        }
        String currentStatus = strVal(existing.get("status"));
        if ("Hoàn tất".equals(currentStatus)) {
            throw new IllegalArgumentException("Đơn hàng đã hoàn tất không thể hủy.");
        }
        if ("Đã hủy".equals(currentStatus)) {
            throw new IllegalArgumentException("Đơn hàng này đã được hủy trước đó.");
        }

        Map<String, Object> updated = new HashMap<>(existing);
        updated.put("status", "Đã hủy");
        String oldNote = strVal(existing.get("note"));
        String cancelTag = "[Khách hủy đơn — Lý do: " + cleanReason + "]";
        updated.put("note", oldNote.isEmpty() ? cancelTag : oldNote + " | " + cancelTag);
        orderDao.saveOrder(updated);
        applyStockDelta(existing.get("items"), 1);
        return updated;
    }

    public boolean markOrderPaid(String orderId, String paymentRef) throws SQLException {
        return orderDao.markOrderPaid(orderId, paymentRef, Instant.now().toString());
    }

    public void deleteOrder(String id) throws SQLException {
        orderDao.deleteOrder(id);
    }

    public Map<String, Object> getOrderStats() throws SQLException {
        return orderDao.getOrderStats();
    }
}
