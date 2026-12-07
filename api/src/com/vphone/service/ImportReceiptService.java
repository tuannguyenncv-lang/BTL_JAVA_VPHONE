package com.vphone.service;

import com.vphone.dao.ImportReceiptDao;
import com.vphone.dao.ProductDao;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ImportReceiptService {
    private final ImportReceiptDao importDao = new ImportReceiptDao();
    private final ProductDao productDao = new ProductDao();
    private final ProductService productService = new ProductService();

    public List<Map<String, Object>> getReceipts(
            String q,
            String supplierId,
            String status,
            String sortBy,
            String sortDir
    ) throws SQLException {
        return importDao.findReceipts(q, supplierId, status, sortBy, sortDir);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> saveReceipt(Map<String, Object> payload) throws SQLException {
        String id = payload.get("id") != null ? String.valueOf(payload.get("id")).trim() : "";
        Map<String, Object> existing = id.isEmpty() ? null : importDao.findById(id);

        if (id.isEmpty()) {
            id = "imp-" + System.currentTimeMillis();
            payload.put("id", id);
        }

        String receiptCode = payload.get("receiptCode") != null
            ? String.valueOf(payload.get("receiptCode")).trim()
            : "";
        if (receiptCode.isEmpty()) {
            receiptCode = existing != null
                ? (String) existing.get("receiptCode")
                : String.format("PN-%04d", 1001 + importDao.countReceipts());
            payload.put("receiptCode", receiptCode);
        }

        String supplierId = String.valueOf(payload.getOrDefault("supplierId", existing != null ? existing.get("supplierId") : ""));
        String newStatus = String.valueOf(payload.getOrDefault("status", existing != null ? existing.get("status") : "Hoàn tất"));
        String oldStatus = existing != null ? String.valueOf(existing.get("status")) : "NONE";

        List<Map<String, Object>> rawItems = payload.get("items") instanceof List
            ? (List<Map<String, Object>>) payload.get("items")
            : (existing != null ? (List<Map<String, Object>>) existing.get("items") : new ArrayList<>());

        List<Map<String, Object>> normalizedItems = new ArrayList<>();
        int totalQty = 0;
        long totalAmt = 0L;

        for (Map<String, Object> item : rawItems) {
            Map<String, Object> norm = new HashMap<>(item);
            int qty = norm.get("quantity") instanceof Number ? Math.max(1, ((Number) norm.get("quantity")).intValue()) : 1;
            long importPrice = norm.get("importPrice") instanceof Number ? Math.max(0L, ((Number) norm.get("importPrice")).longValue()) : 0L;
            long suggestedSellPrice = norm.get("suggestedSellPrice") instanceof Number
                ? ((Number) norm.get("suggestedSellPrice")).longValue()
                : 0L;
            boolean isNewProduct = Boolean.TRUE.equals(norm.get("isNewProduct"));
            String productId = norm.get("productId") != null ? String.valueOf(norm.get("productId")).trim() : "";

            // Auto-create new product into catalog if entered directly on the import receipt
            if ((isNewProduct || productId.isEmpty()) && existing == null) {
                Map<String, Object> newProd = new HashMap<>();
                String prodName = String.valueOf(norm.getOrDefault("productName", "Sản phẩm nhập mới"));
                String brand = String.valueOf(norm.getOrDefault("brand", "Chính hãng"));
                String category = String.valueOf(norm.getOrDefault("category", "iphone"));
                String image = String.valueOf(norm.getOrDefault(
                    "image",
                    "/assets/images/product_iphone_titanium_1794800168385.jpg"
                ));
                long sellPrice = suggestedSellPrice > 0
                    ? suggestedSellPrice
                    : Math.round(importPrice * 1.15);

                newProd.put("name", prodName);
                newProd.put("brand", brand);
                newProd.put("category", category);
                newProd.put("price", sellPrice);
                newProd.put("costPrice", importPrice);
                newProd.put("stockQuantity", 0);
                newProd.put("supplierId", supplierId);
                newProd.put("statusNote", "Hàng mới về");
                newProd.put("image", image);
                newProd.put("storages", List.of("Tiêu chuẩn"));
                newProd.put("colors", List.of(Map.of("name", "Mặc định", "hex", "#1A1A18")));
                newProd.put("description", "Sản phẩm chính hãng nhập từ " + payload.getOrDefault("supplierName", "Nhà cung cấp"));
                newProd.put("specs", List.of(Map.of("label", "Bảo hành", "value", "12 tháng chính hãng")));
                newProd.put("inStock", false);
                newProd.put("isVisible", true);
                newProd.put("createdAt", Instant.now().toString());

                Map<String, Object> created = productService.saveProduct(newProd);
                productId = String.valueOf(created.get("id"));
                norm.put("productId", productId);
                norm.put("isNewProduct", false);
            }

            long lineTotal = importPrice * qty;
            norm.put("quantity", qty);
            norm.put("importPrice", importPrice);
            norm.put("suggestedSellPrice", suggestedSellPrice);
            norm.put("lineTotal", lineTotal);

            totalQty += qty;
            totalAmt += lineTotal;
            normalizedItems.add(norm);
        }

        payload.put("items", normalizedItems);
        payload.put("totalQuantity", totalQty);
        payload.put("totalAmount", totalAmt);

        long paidAmount = payload.get("paidAmount") instanceof Number
            ? ((Number) payload.get("paidAmount")).longValue()
            : (existing != null && existing.get("paidAmount") instanceof Number
                ? ((Number) existing.get("paidAmount")).longValue()
                : totalAmt);
        payload.put("paidAmount", paidAmount);

        if (!payload.containsKey("paymentStatus") || payload.get("paymentStatus") == null) {
            String pStatus = paidAmount >= totalAmt ? "Đã thanh toán" : (paidAmount > 0 ? "Công nợ một phần" : "Chưa thanh toán");
            payload.put("paymentStatus", pStatus);
        }

        if (existing != null) {
            payload.putIfAbsent("supplierName", existing.get("supplierName"));
            payload.putIfAbsent("warehouse", existing.get("warehouse"));
            payload.putIfAbsent("note", existing.get("note"));
            payload.putIfAbsent("createdAt", existing.get("createdAt"));
        }
        payload.put("status", newStatus);

        importDao.saveReceipt(payload);

        // Inventory Synchronization based on status transition
        boolean wasCompleted = "Hoàn tất".equals(oldStatus);
        boolean isCompleted = "Hoàn tất".equals(newStatus);

        if (!wasCompleted && isCompleted) {
            for (Map<String, Object> item : normalizedItems) {
                String pid = String.valueOf(item.getOrDefault("productId", ""));
                if (pid.isEmpty()) continue;
                int qty = ((Number) item.get("quantity")).intValue();
                long importPrice = ((Number) item.get("importPrice")).longValue();
                boolean updateSell = Boolean.TRUE.equals(item.get("updateSellPrice"));
                Long sellPrice = updateSell && item.get("suggestedSellPrice") instanceof Number
                    ? ((Number) item.get("suggestedSellPrice")).longValue()
                    : null;
                productDao.adjustStockAndCost(pid, qty, importPrice, sellPrice, supplierId);
            }
        } else if (wasCompleted && !isCompleted) {
            List<Map<String, Object>> prevItems = existing != null
                ? (List<Map<String, Object>>) existing.get("items")
                : normalizedItems;
            for (Map<String, Object> item : prevItems) {
                String pid = String.valueOf(item.getOrDefault("productId", ""));
                if (pid.isEmpty()) continue;
                int qty = ((Number) item.get("quantity")).intValue();
                productDao.adjustStockAndCost(pid, -qty, null, null, null);
            }
        }

        return importDao.findById(id);
    }

    @SuppressWarnings("unchecked")
    public void deleteReceipt(String id) throws SQLException {
        Map<String, Object> existing = importDao.findById(id);
        if (existing != null && "Hoàn tất".equals(existing.get("status"))) {
            List<Map<String, Object>> items = (List<Map<String, Object>>) existing.get("items");
            for (Map<String, Object> item : items) {
                String pid = String.valueOf(item.getOrDefault("productId", ""));
                if (pid.isEmpty()) continue;
                int qty = ((Number) item.get("quantity")).intValue();
                productDao.adjustStockAndCost(pid, -qty, null, null, null);
            }
        }
        importDao.deleteReceipt(id);
    }
}

