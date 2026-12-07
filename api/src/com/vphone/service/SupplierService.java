package com.vphone.service;

import com.vphone.dao.SupplierDao;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class SupplierService {
    private final SupplierDao supplierDao = new SupplierDao();

    public List<Map<String, Object>> getSuppliers(String q, String status, String sortBy, String sortDir) throws SQLException {
        return supplierDao.findSuppliers(q, status, sortBy, sortDir);
    }

    public Map<String, Object> saveSupplier(Map<String, Object> supplier) throws SQLException {
        String id = supplier.get("id") != null ? String.valueOf(supplier.get("id")).trim() : "";
        if (id.isEmpty()) {
            id = "sup-" + System.currentTimeMillis();
            supplier.put("id", id);
        }
        String code = supplier.get("code") != null ? String.valueOf(supplier.get("code")).trim() : "";
        if (code.isEmpty()) {
            int next = supplierDao.countSuppliers() + 1;
            code = String.format("NCC-%03d", next);
            supplier.put("code", code);
        }
        supplierDao.saveSupplier(supplier);
        return supplierDao.findById(id);
    }

    public void deleteSupplier(String id) throws SQLException {
        supplierDao.deleteSupplier(id);
    }
}

