package com.vphone.service;

import com.vphone.dao.OrderDao;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public class OrderService {
    private final OrderDao orderDao = new OrderDao();

    public List<Map<String, Object>> getOrders(String q, String status, String sortBy, String sortDir) throws SQLException {
        return orderDao.findOrders(q, status, sortBy, sortDir);
    }

    public Map<String, Object> findByOrderCode(String orderCode) throws SQLException {
        return orderDao.findByOrderCode(orderCode);
    }

    public Map<String, Object> saveOrder(Map<String, Object> order) throws SQLException {
        if (!order.containsKey("id") || order.get("id") == null || ((String) order.get("id")).trim().isEmpty()) {
            order.put("id", "ord-" + System.currentTimeMillis());
        }
        if (!order.containsKey("orderCode") || order.get("orderCode") == null || ((String) order.get("orderCode")).trim().isEmpty()) {
            order.put("orderCode", "VP-" + (System.currentTimeMillis() % 1000000));
        }
        if (!order.containsKey("paymentStatus") || order.get("paymentStatus") == null) {
            order.put("paymentStatus", "UNPAID");
        }
        orderDao.saveOrder(order);
        return order;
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
