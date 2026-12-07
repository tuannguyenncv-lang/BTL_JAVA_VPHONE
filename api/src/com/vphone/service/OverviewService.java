package com.vphone.service;

import com.vphone.dao.AppointmentDao;
import com.vphone.dao.ArticleDao;
import com.vphone.dao.BrandDao;
import com.vphone.dao.ImportReceiptDao;
import com.vphone.dao.OrderDao;
import com.vphone.dao.ProductDao;
import com.vphone.dao.SupplierDao;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;

public class OverviewService {
    private final ProductDao productDao = new ProductDao();
    private final BrandDao brandDao = new BrandDao();
    private final ArticleDao articleDao = new ArticleDao();
    private final OrderDao orderDao = new OrderDao();
    private final AppointmentDao appointmentDao = new AppointmentDao();
    private final SupplierDao supplierDao = new SupplierDao();
    private final ImportReceiptDao importReceiptDao = new ImportReceiptDao();

    public Map<String, Object> getOverviewStats() throws SQLException {
        Map<String, Object> stats = new HashMap<>();
        stats.put("productCount", productDao.countProducts());
        stats.put("brandCount", brandDao.countBrands());
        stats.put("articleCount", articleDao.countArticles());
        stats.put("appointmentCount", appointmentDao.countAppointments());
        stats.put("supplierCount", supplierDao.countSuppliers());

        Map<String, Object> importStats = importReceiptDao.getImportStats();
        stats.put("importCount", importStats.getOrDefault("importCount", 0));
        stats.put("totalImportCost", importStats.getOrDefault("totalImportCost", 0L));

        Map<String, Object> orderStats = orderDao.getOrderStats();
        stats.put("orderCount", orderStats.getOrDefault("orderCount", 0));
        stats.put("totalRevenue", orderStats.getOrDefault("totalRevenue", 0L));
        stats.put("pendingOrderCount", orderStats.getOrDefault("pendingOrderCount", 0));

        // 5 most recent orders for dashboard preview
        stats.put("recentOrders", orderDao.findOrders(null, null, "createdAt", "desc").stream().limit(5).toList());

        return stats;
    }
}
