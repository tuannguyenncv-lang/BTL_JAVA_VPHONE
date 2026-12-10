package com.vphone.server;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import com.vphone.config.DatabaseConfig;
import com.vphone.controller.AdminCustomerController;
import com.vphone.controller.AppearanceController;
import com.vphone.controller.AppointmentController;
import com.vphone.controller.ArticleController;
import com.vphone.controller.AuthController;
import com.vphone.controller.BrandController;
import com.vphone.controller.CustomerController;
import com.vphone.controller.ImportReceiptController;
import com.vphone.controller.MediaController;
import com.vphone.controller.OrderController;
import com.vphone.controller.OverviewController;
import com.vphone.controller.PaymentController;
import com.vphone.controller.ProductController;
import com.vphone.controller.PublicStorefrontController;
import com.vphone.controller.SettingController;
import com.vphone.controller.SupplierController;
import com.vphone.util.HttpUtils;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.util.Map;
import java.util.concurrent.Executors;

/**
 * Main HTTP Server Entry Point for VPhone Flagship & Tech Boutique.
 */
public class VPhoneServer {
    private static final int DEFAULT_PORT = 8080;

    public static void main(String[] args) throws IOException {
        int port = DEFAULT_PORT;
        String envPort = System.getenv("PORT");
        if (envPort != null && !envPort.isBlank()) {
            try {
                port = Integer.parseInt(envPort.trim());
            } catch (NumberFormatException ignored) {}
        }

        // 1. Initialize Database configuration & schema
        DatabaseConfig.initDatabase();

        // 2. Create embedded HTTP server with virtual threads
        HttpServer server = HttpServer.create(new InetSocketAddress("0.0.0.0", port), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());

        // 3. Mount handlers (API, Uploads, and built React SPA fallback for production/Docker)
        server.createContext("/api/", new ApiDispatcher());
        server.createContext("/uploads/", new StaticUploadsHandler());
        server.createContext("/", new StaticClientHandler());

        server.start();
        System.out.printf("[VPhoneServer] REST API Server running at http://0.0.0.0:%d%n", port);
    }

    /**
     * Dispatcher routing incoming /api/* requests to dedicated module controllers.
     */
    public static class ApiDispatcher implements HttpHandler {
        private final AuthController authController = new AuthController();
        private final CustomerController customerController = new CustomerController();
        private final ProductController productController = new ProductController();
        private final BrandController brandController = new BrandController();
        private final ArticleController articleController = new ArticleController();
        private final OrderController orderController = new OrderController();
        private final PaymentController paymentController = new PaymentController();
        private final AppointmentController appointmentController = new AppointmentController();
        private final AppearanceController appearanceController = new AppearanceController();
        private final SettingController settingController = new SettingController();
        private final MediaController mediaController = new MediaController();
        private final OverviewController overviewController = new OverviewController();
        private final PublicStorefrontController publicStorefrontController = new PublicStorefrontController();
        private final SupplierController supplierController = new SupplierController();
        private final ImportReceiptController importReceiptController = new ImportReceiptController();
        private final AdminCustomerController adminCustomerController = new AdminCustomerController();

        @Override
        public void handle(HttpExchange ex) throws IOException {
            try {
                HttpUtils.addCorsHeaders(ex);
                String method = ex.getRequestMethod();

                // Handle preflight OPTIONS
                if ("OPTIONS".equalsIgnoreCase(method)) {
                    ex.sendResponseHeaders(204, -1);
                    return;
                }

                String path = ex.getRequestURI().getPath();
                Map<String, String> qMap = HttpUtils.parseQuery(ex.getRequestURI());

                // Health check
                if ("/api/health".equals(path)) {
                    HttpUtils.sendJson(ex, 200, Map.of("ok", true, "server", "java", "database", DatabaseConfig.isOracle() ? "oracle" : "sqlite"));
                    return;
                }

                // Authentication module
                if (path.startsWith("/api/auth/")) {
                    authController.handle(ex, path, method);
                    return;
                }

                // Customer accounts & profile module
                if (path.startsWith("/api/customer/")) {
                    customerController.handle(ex, path, method);
                    return;
                }

                // Public Storefront aggregation
                if ("/api/public-storefront".equals(path)) {
                    publicStorefrontController.handle(ex, method);
                    return;
                }

                // Overview & Stats
                if ("/api/overview".equals(path)) {
                    overviewController.handle(ex, method);
                    return;
                }

                // Products module
                if (path.startsWith("/api/products")) {
                    productController.handle(ex, path, method, qMap);
                    return;
                }

                // Brands module
                if (path.startsWith("/api/brands")) {
                    brandController.handle(ex, path, method);
                    return;
                }

                // Articles module
                if (path.startsWith("/api/articles")) {
                    articleController.handle(ex, path, method, qMap);
                    return;
                }

                // Orders module
                if (path.startsWith("/api/orders")) {
                    orderController.handle(ex, path, method, qMap);
                    return;
                }

                // Online Payments & Webhook Callback module
                if (path.startsWith("/api/payments/")) {
                    paymentController.handle(ex, path, method);
                    return;
                }

                // Appointments module
                if (path.startsWith("/api/appointments")) {
                    appointmentController.handle(ex, path, method);
                    return;
                }

                // Appearance & Hero/Video Showcase
                if ("/api/appearance".equals(path)) {
                    appearanceController.handle(ex, method);
                    return;
                }

                // Store Settings
                if ("/api/settings".equals(path)) {
                    settingController.handle(ex, method);
                    return;
                }

                // Media Manager & Uploads
                if (path.startsWith("/api/media/")) {
                    mediaController.handle(ex, path, method, qMap);
                    return;
                }

                // Suppliers module
                if (path.startsWith("/api/suppliers")) {
                    supplierController.handle(ex, path, method, qMap);
                    return;
                }

                // Import Receipts module
                if (path.startsWith("/api/imports")) {
                    importReceiptController.handle(ex, path, method, qMap);
                    return;
                }

                // Admin Customer / User Management module
                if (path.startsWith("/api/admin/customers")) {
                    adminCustomerController.handle(ex, path, method, qMap);
                    return;
                }

                // 404 Not Found
                HttpUtils.sendJson(ex, 404, Map.of("success", false, "error", "Endpoint không tồn tại"));
            } catch (Exception err) {
                err.printStackTrace();
                HttpUtils.sendJson(ex, 500, Map.of("success", false, "error", err.getMessage()));
            }
        }
    }
}
