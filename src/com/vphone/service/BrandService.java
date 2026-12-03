package com.vphone.service;

import com.vphone.dao.BrandDao;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class BrandService {
    private final BrandDao brandDao = new BrandDao();

    public List<Map<String, Object>> getBrands() throws SQLException {
        return brandDao.findAllBrands();
    }

    public Map<String, Object> saveBrand(Map<String, Object> brand) throws SQLException {
        if (!brand.containsKey("id") || brand.get("id") == null || ((String) brand.get("id")).trim().isEmpty()) {
            brand.put("id", "brand-" + System.currentTimeMillis());
        }
        brandDao.saveBrand(brand);
        return brand;
    }

    public void deleteBrand(String id) throws SQLException {
        brandDao.deleteBrand(id);
    }

    public int getBrandCount() throws SQLException {
        return brandDao.countBrands();
    }
}

