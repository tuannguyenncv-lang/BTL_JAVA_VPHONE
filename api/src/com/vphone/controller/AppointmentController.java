package com.vphone.controller;

import com.sun.net.httpserver.HttpExchange;
import com.vphone.service.AppointmentService;
import com.vphone.util.HttpUtils;
import com.vphone.util.JsonUtils;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

public class AppointmentController {
    private final AppointmentService appointmentService = new AppointmentService();

    public void handle(HttpExchange ex, String path, String method) throws IOException, SQLException {
        if ("GET".equalsIgnoreCase(method)) {
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", appointmentService.getAppointments()));
        } else if ("POST".equalsIgnoreCase(method)) {
            Map<String, Object> ap = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            Map<String, Object> saved = appointmentService.saveAppointment(ap);
            HttpUtils.sendJson(ex, 201, Map.of("success", true, "data", saved));
        } else if ("PATCH".equalsIgnoreCase(method) || "PUT".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            Map<String, Object> ap = JsonUtils.fromJson(HttpUtils.readBody(ex), Map.class);
            ap.put("id", id);
            Map<String, Object> saved = appointmentService.saveAppointment(ap);
            HttpUtils.sendJson(ex, 200, Map.of("success", true, "data", saved));
        } else if ("DELETE".equalsIgnoreCase(method)) {
            String id = path.substring(path.lastIndexOf('/') + 1);
            appointmentService.deleteAppointment(id);
            HttpUtils.sendJson(ex, 200, Map.of("success", true));
        } else {
            HttpUtils.sendJson(ex, 405, Map.of("success", false, "error", "Method Not Allowed"));
        }
    }
}

