package com.vphone.service;

import com.vphone.dao.SettingDao;
import com.vphone.util.JsonUtils;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;

public class SettingService {
    private final SettingDao settingDao = new SettingDao();

    public String getRawSetting(String key) throws SQLException {
        return settingDao.getSetting(key);
    }

    public Map<String, Object> getSettingAsMap(String key) throws SQLException {
        String val = settingDao.getSetting(key);
        if (val == null) return new HashMap<>();
        return JsonUtils.fromJson(val, Map.class);
    }

    public void setSetting(String key, String val) throws SQLException {
        settingDao.setSetting(key, val);
    }

    public Map<String, Object> getAppearance() throws SQLException {
        Map<String, Object> app = new HashMap<>();
        app.put("hero", getSettingAsMap("hero"));
        app.put("videoShowcase", getSettingAsMap("videoShowcase"));
        return app;
    }

    public void saveAppearance(Map<String, Object> body) throws SQLException {
        if (body.containsKey("hero")) {
            setSetting("hero", JsonUtils.toJson(body.get("hero")));
        }
        if (body.containsKey("videoShowcase")) {
            setSetting("videoShowcase", JsonUtils.toJson(body.get("videoShowcase")));
        }
    }
}

