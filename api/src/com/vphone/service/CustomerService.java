package com.vphone.service;

import com.vphone.dao.CustomerDao;
import com.vphone.dao.OrderDao;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

public class CustomerService {
    private static final long SESSION_TTL_MS = 30L * 24 * 3600 * 1000;
    private static final long RESET_TTL_MS = 10L * 60 * 1000L;
    private final CustomerDao customerDao = new CustomerDao();
    private final OrderDao orderDao = new OrderDao();

    private static class ResetEntry {
        final String customerId;
        final String code;
        final long expiresAt;
        ResetEntry(String customerId, String code, long expiresAt) {
            this.customerId = customerId;
            this.code = code;
            this.expiresAt = expiresAt;
        }
    }

    private static final ConcurrentHashMap<String, ResetEntry> RESET_CODES = new ConcurrentHashMap<>();

    public static class AuthResult {
        public boolean success;
        public int statusCode = 200;
        public String error;
        public String token;
        public Map<String, Object> customer;

        public static AuthResult fail(int statusCode, String error) {
            AuthResult r = new AuthResult();
            r.success = false;
            r.statusCode = statusCode;
            r.error = error;
            return r;
        }

        public static AuthResult ok(String token, Map<String, Object> customer) {
            AuthResult r = new AuthResult();
            r.success = true;
            r.token = token;
            r.customer = customer;
            return r;
        }
    }

    public static String hashPassword(String raw) {
        byte[] salt = new byte[12];
        new SecureRandom().nextBytes(salt);
        String saltHex = HexFormat.of().formatHex(salt);
        return saltHex + ":" + sha256(saltHex + ":" + raw);
    }

    public static boolean verifyPassword(String raw, String storedHash) {
        if (raw == null || storedHash == null) return false;
        int idx = storedHash.indexOf(':');
        if (idx <= 0) return false;
        String saltHex = storedHash.substring(0, idx);
        String expected = storedHash.substring(idx + 1);
        return expected.equals(sha256(saltHex + ":" + raw));
    }

    private static String sha256(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private String issueSessionToken(String customerId) throws SQLException {
        byte[] bytes = new byte[18];
        new SecureRandom().nextBytes(bytes);
        String token = "cust_" + HexFormat.of().formatHex(bytes) + System.currentTimeMillis();
        customerDao.saveSession(token, customerId, System.currentTimeMillis() + SESSION_TTL_MS);
        return token;
    }

    public AuthResult register(Map<String, Object> body) throws SQLException {
        if (body == null) return AuthResult.fail(400, "Dữ liệu đăng ký không hợp lệ.");
        String fullName = str(body.get("fullName")).trim();
        String phone = str(body.get("phone")).replaceAll("[^0-9]", "");
        String email = str(body.get("email")).trim();
        String password = str(body.get("password"));
        String address = str(body.get("address")).trim();

        if (fullName.length() < 2) {
            return AuthResult.fail(400, "Vui lòng nhập họ và tên (tối thiểu 2 ký tự).");
        }
        if (phone.length() < 9 || phone.length() > 12) {
            return AuthResult.fail(400, "Số điện thoại hợp lệ cần 9–12 chữ số.");
        }
        if (password.length() < 6) {
            return AuthResult.fail(400, "Mật khẩu cần tối thiểu 6 ký tự.");
        }
        if (customerDao.existsPhone(phone, null)) {
            return AuthResult.fail(409, "Số điện thoại này đã được đăng ký tài khoản.");
        }
        if (!email.isEmpty() && customerDao.existsEmail(email, null)) {
            return AuthResult.fail(409, "Email này đã được đăng ký tài khoản.");
        }

        String id = "cust-" + System.currentTimeMillis();
        Map<String, Object> created = customerDao.insert(
            id,
            fullName,
            phone,
            email.isEmpty() ? null : email,
            hashPassword(password),
            address.isEmpty() ? null : address
        );
        String token = issueSessionToken(id);
        return AuthResult.ok(token, created);
    }

    public AuthResult login(Map<String, Object> body) throws SQLException {
        if (body == null) return AuthResult.fail(400, "Vui lòng nhập thông tin đăng nhập.");
        String identifier = str(body.get("identifier")).trim();
        if (identifier.isEmpty()) identifier = str(body.get("phone")).trim();
        if (identifier.isEmpty()) identifier = str(body.get("email")).trim();
        String password = str(body.get("password"));

        if (identifier.isEmpty() || password.isEmpty()) {
            return AuthResult.fail(400, "Vui lòng nhập số điện thoại/email và mật khẩu.");
        }

        Map<String, Object> row = customerDao.findByIdentifierWithHash(identifier);
        if (row == null || !verifyPassword(password, str(row.get("passwordHash")))) {
            return AuthResult.fail(401, "Tài khoản hoặc mật khẩu không chính xác.");
        }

        String id = str(row.get("id"));
        String token = issueSessionToken(id);
        Map<String, Object> safe = new HashMap<>(row);
        safe.remove("passwordHash");
        return AuthResult.ok(token, safe);
    }

    public Map<String, Object> getCustomerBySession(String token) throws SQLException {
        String customerId = customerDao.findCustomerIdBySession(token);
        if (customerId == null) return null;
        return customerDao.findById(customerId);
    }

    public void logout(String token) throws SQLException {
        customerDao.deleteSession(token);
    }

    public AuthResult updateProfile(String customerId, Map<String, Object> body) throws SQLException {
        if (body == null) return AuthResult.fail(400, "Dữ liệu cập nhật không hợp lệ.");
        Map<String, Object> current = customerDao.findById(customerId);
        if (current == null) return AuthResult.fail(404, "Không tìm thấy tài khoản khách hàng.");

        String fullName = str(body.get("fullName")).trim();
        String phone = str(body.get("phone")).replaceAll("[^0-9]", "");
        String email = str(body.get("email")).trim();
        String address = str(body.get("address")).trim();

        if (fullName.length() < 2) {
            return AuthResult.fail(400, "Vui lòng nhập họ và tên hợp lệ.");
        }
        if (phone.length() < 9 || phone.length() > 12) {
            return AuthResult.fail(400, "Số điện thoại hợp lệ cần 9–12 chữ số.");
        }
        if (customerDao.existsPhone(phone, customerId)) {
            return AuthResult.fail(409, "Số điện thoại này đã thuộc tài khoản khác.");
        }
        if (!email.isEmpty() && customerDao.existsEmail(email, customerId)) {
            return AuthResult.fail(409, "Email này đã thuộc tài khoản khác.");
        }

        Map<String, Object> updated = customerDao.updateProfile(
            customerId,
            fullName,
            phone,
            email.isEmpty() ? null : email,
            address.isEmpty() ? null : address
        );
        return AuthResult.ok(null, updated);
    }

    public void syncOrderShippingToProfile(Map<String, Object> customer, Map<String, Object> order) {
        if (customer == null || order == null) return;
        try {
            String customerId = str(customer.get("id"));
            String currentName = str(customer.get("fullName"));
            String currentPhone = str(customer.get("phone"));
            String currentEmail = str(customer.get("email"));
            String currentAddr = str(customer.get("address"));

            String orderName = str(order.get("customerName")).trim();
            String orderAddr = str(order.get("customerAddress")).trim();
            String shippingMethod = str(order.get("shippingMethod")).trim();

            // Save delivery address (not showroom pickup placeholder) if customer profile has none yet
            String nextName = !orderName.isEmpty() ? orderName : currentName;
            String nextAddr = currentAddr;
            boolean isPickup = "Nhận tại showroom".equalsIgnoreCase(shippingMethod);
            if (!isPickup && !orderAddr.isEmpty() && (currentAddr.isEmpty() || Boolean.TRUE.equals(order.get("saveAddressToProfile")))) {
                nextAddr = orderAddr;
            }
            if (!nextName.equals(currentName) || !nextAddr.equals(currentAddr)) {
                customerDao.updateProfile(
                    customerId,
                    nextName,
                    currentPhone,
                    currentEmail.isEmpty() ? null : currentEmail,
                    nextAddr.isEmpty() ? null : nextAddr
                );
            }
        } catch (Exception ignored) {
        }
    }

    public List<Map<String, Object>> getOrdersForCustomer(Map<String, Object> customer) throws SQLException {
        return orderDao.findByCustomer(str(customer.get("id")), str(customer.get("phone")));
    }

    public List<Map<String, Object>> listCustomers(String search) throws SQLException {
        return customerDao.listAll(search);
    }

    public AuthResult createByAdmin(Map<String, Object> body) throws SQLException {
        if (body == null) return AuthResult.fail(400, "Dữ liệu tạo tài khoản không hợp lệ.");
        String fullName = str(body.get("fullName")).trim();
        String phone = str(body.get("phone")).replaceAll("[^0-9]", "");
        String email = str(body.get("email")).trim();
        String password = str(body.get("password"));
        String address = str(body.get("address")).trim();
        String role = "QUAN_TRI".equalsIgnoreCase(str(body.get("role")).trim()) ? "QUAN_TRI" : "KHACH_HANG";

        if (fullName.length() < 2) {
            return AuthResult.fail(400, "Vui lòng nhập họ và tên (tối thiểu 2 ký tự).");
        }
        if (phone.length() < 9 || phone.length() > 12) {
            return AuthResult.fail(400, "Số điện thoại hợp lệ cần 9–12 chữ số.");
        }
        if (password.length() < 6) {
            return AuthResult.fail(400, "Mật khẩu cần tối thiểu 6 ký tự.");
        }
        if (customerDao.existsPhone(phone, null)) {
            return AuthResult.fail(409, "Số điện thoại này đã được đăng ký tài khoản.");
        }
        if (!email.isEmpty() && customerDao.existsEmail(email, null)) {
            return AuthResult.fail(409, "Email này đã được đăng ký tài khoản.");
        }

        String id = "cust-" + System.currentTimeMillis();
        Map<String, Object> created = customerDao.insert(
            id,
            fullName,
            phone,
            email.isEmpty() ? null : email,
            hashPassword(password),
            address.isEmpty() ? null : address,
            role
        );
        return AuthResult.ok(null, created);
    }

    public AuthResult updateByAdmin(String id, Map<String, Object> body) throws SQLException {
        if (id == null || id.isBlank()) return AuthResult.fail(400, "Thiếu ID người dùng.");
        Map<String, Object> existing = customerDao.findById(id);
        if (existing == null) return AuthResult.fail(404, "Không tìm thấy người dùng.");

        String fullName = str(body.get("fullName")).trim();
        String phone = str(body.get("phone")).replaceAll("[^0-9]", "");
        String email = str(body.get("email")).trim();
        String address = str(body.get("address")).trim();
        String newPassword = str(body.get("password"));
        String rawRole = body.get("role") != null ? str(body.get("role")).trim() : str(existing.get("role"));
        String nextRole = "QUAN_TRI".equalsIgnoreCase(rawRole) ? "QUAN_TRI" : "KHACH_HANG";

        if (fullName.isEmpty()) return AuthResult.fail(400, "Vui lòng nhập họ tên.");
        if (phone.length() < 9 || phone.length() > 12) {
            return AuthResult.fail(400, "Số điện thoại hợp lệ cần 9–12 chữ số.");
        }
        if (customerDao.existsPhone(phone, id)) {
            return AuthResult.fail(409, "Số điện thoại này đã thuộc tài khoản khác.");
        }
        if (!email.isEmpty() && customerDao.existsEmail(email, id)) {
            return AuthResult.fail(409, "Email này đã thuộc tài khoản khác.");
        }
        String nextHash = null;
        if (!newPassword.isEmpty()) {
            if (newPassword.length() < 6) return AuthResult.fail(400, "Mật khẩu mới cần tối thiểu 6 ký tự.");
            nextHash = hashPassword(newPassword);
        }

        Map<String, Object> updated = customerDao.updateByAdmin(
            id,
            fullName,
            phone,
            email.isEmpty() ? null : email,
            address.isEmpty() ? null : address,
            nextHash,
            nextRole
        );
        return AuthResult.ok(null, updated);
    }

    public boolean deleteByAdmin(String id) throws SQLException {
        return customerDao.deleteById(id);
    }

    public Map<String, Object> requestPasswordReset(String identifier) throws SQLException {
        String email = str(identifier).trim().toLowerCase();
        if (email.isEmpty() || !email.contains("@")) {
            throw new IllegalArgumentException("Vui lòng nhập email hợp lệ đã đăng ký.");
        }
        Map<String, Object> row = customerDao.findByIdentifierWithHash(email);
        if (row == null || !email.equalsIgnoreCase(str(row.get("email")).trim())) {
            throw new IllegalArgumentException("Không tìm thấy tài khoản khách hàng với email này.");
        }
        String customerId = str(row.get("id"));
        int num = 100000 + new SecureRandom().nextInt(900000);
        String code = String.valueOf(num);
        RESET_CODES.put(email, new ResetEntry(customerId, code, System.currentTimeMillis() + RESET_TTL_MS));

        int atIdx = email.indexOf('@');
        String local = email.substring(0, atIdx);
        String maskedEmail = (local.length() > 2 ? local.substring(0, 2) + "***" : "***") + email.substring(atIdx);
        return Map.of(
            "maskedEmail", maskedEmail,
            "code", code,
            "message", "Mã xác nhận đã được cấp cho email " + maskedEmail + "."
        );
    }

    public void resetPassword(String identifier, String code, String newPassword) throws SQLException {
        String idTrim = str(identifier).trim().toLowerCase();
        String cTrim = str(code).trim();
        String pass = str(newPassword);
        if (idTrim.isEmpty() || cTrim.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng nhập tài khoản và mã xác nhận.");
        }
        if (pass.length() < 6) {
            throw new IllegalArgumentException("Mật khẩu mới cần tối thiểu 6 ký tự.");
        }
        ResetEntry entry = RESET_CODES.get(idTrim);
        if (entry == null || System.currentTimeMillis() > entry.expiresAt || !entry.code.equals(cTrim)) {
            throw new IllegalArgumentException("Mã xác nhận không đúng hoặc đã hết hạn.");
        }
        customerDao.updatePassword(entry.customerId, hashPassword(pass));
        RESET_CODES.remove(idTrim);
    }

    private static String str(Object o) {
        return o == null ? "" : String.valueOf(o);
    }
}

