package com.vphone.service;

import com.vphone.dao.ProductDao;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class ProductService {
    private final ProductDao productDao = new ProductDao();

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
        productDao.deleteProduct(id);
    }

    public int getProductCount() throws SQLException {
        return productDao.countProducts();
    }
}
