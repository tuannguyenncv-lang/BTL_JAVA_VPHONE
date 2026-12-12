package com.vphone.service;

import com.vphone.dao.OrderDao;
import com.vphone.dao.ProductDao;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class ProductService {
    private final ProductDao productDao = new ProductDao();
    private final OrderDao orderDao = new OrderDao();

    public List<Map<String, Object>> getProducts(String q, String category, String status, String sortBy, String sortDir) throws SQLException {
        return productDao.findProducts(q, category, status, sortBy, sortDir);
    }

    public Map<String, Object> getProductBySlug(String slugOrId) throws SQLException {
        return productDao.findBySlugOrId(slugOrId);
    }

    public Map<String, Object> saveProduct(Map<String, Object> product) throws SQLException {
        if (!product.containsKey("id") || product.get("id") == null || ((String) product.get("id")).trim().isEmpty()) {
            product.put("id", "prod-" + System.currentTimeMillis());
        }
        String rawSlug = product.get("slug") != null ? String.valueOf(product.get("slug")).trim() : "";
        if (rawSlug.isEmpty()) {
            rawSlug = ProductDao.toSlug((String) product.get("name"));
        } else {
            rawSlug = ProductDao.toSlug(rawSlug);
        }
        product.put("slug", rawSlug);
        productDao.saveProduct(product);
        return product;
    }

    public void deleteProduct(String id) throws SQLException {
        if (id == null || id.isBlank()) {
            throw new IllegalArgumentException("Mã sản phẩm không hợp lệ.");
        }
        String targetId = id.trim();
        for (Map<String, Object> ord : orderDao.findOrders(null, null, null, null)) {
            Object itemsObj = ord.get("items");
            if (!(itemsObj instanceof List<?> items)) continue;
            for (Object entry : items) {
                if (!(entry instanceof Map<?, ?> item)) continue;
                Object pid = item.get("productId");
                if (pid != null && targetId.equals(pid.toString().trim())) {
                    String orderCode = ord.get("orderCode") != null ? ord.get("orderCode").toString() : "";
                    throw new IllegalStateException(
                        "Không thể xóa sản phẩm đã có trong đơn hàng (#" + orderCode + "). Bạn có thể ẩn sản phẩm thay vì xóa."
                    );
                }
            }
        }
        productDao.deleteProduct(targetId);
    }

    public int getProductCount() throws SQLException {
        return productDao.countProducts();
    }
}
