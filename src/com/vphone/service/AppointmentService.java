package com.vphone.service;

import com.vphone.dao.AppointmentDao;
import java.sql.SQLException;
import java.util.List;
import java.util.Map;

public class AppointmentService {
    private final AppointmentDao appointmentDao = new AppointmentDao();

    public List<Map<String, Object>> getAppointments() throws SQLException {
        return appointmentDao.findAllAppointments();
    }

    public Map<String, Object> saveAppointment(Map<String, Object> appointment) throws SQLException {
        if (!appointment.containsKey("id") || appointment.get("id") == null || ((String) appointment.get("id")).trim().isEmpty()) {
            appointment.put("id", "apt-" + System.currentTimeMillis());
        }
        appointmentDao.saveAppointment(appointment);
        return appointment;
    }

    public void deleteAppointment(String id) throws SQLException {
        appointmentDao.deleteAppointment(id);
    }

    public int getAppointmentCount() throws SQLException {
        return appointmentDao.countAppointments();
    }
}

