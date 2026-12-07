package com.vphone.server;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Path;

/**
 * Serves the built React SPA from client/dist/ when running in production/Docker,
 * falling back to index.html for client-side React Router routes.
 */
public class StaticClientHandler implements HttpHandler {
    private static final String DIST_DIR =
        System.getenv("CLIENT_DIST_DIR") != null && !System.getenv("CLIENT_DIST_DIR").isBlank()
            ? System.getenv("CLIENT_DIST_DIR")
            : "client/dist";

    @Override
    public void handle(HttpExchange ex) throws IOException {
        String reqPath = ex.getRequestURI().getPath();
        if (reqPath == null || reqPath.isEmpty() || "/".equals(reqPath)) {
            reqPath = "/index.html";
        }

        Path distRoot = new File(DIST_DIR).toPath().toAbsolutePath().normalize();
        String rel = reqPath.startsWith("/") ? reqPath.substring(1) : reqPath;
        Path candidate = distRoot.resolve(rel).normalize();

        File target = candidate.startsWith(distRoot) ? candidate.toFile() : null;
        if (target == null || !target.exists() || target.isDirectory()) {
            // SPA fallback for React Router paths (/admin/..., /san-pham/..., /tin-tuc/...)
            target = distRoot.resolve("index.html").toFile();
        }

        if (!target.exists() || target.isDirectory()) {
            String msg = "VPhone API Server is running. Build client/dist or open Vite dev server.";
            byte[] bytes = msg.getBytes(java.nio.charset.StandardCharsets.UTF_8);
            ex.getResponseHeaders().set("Content-Type", "text/plain; charset=UTF-8");
            ex.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = ex.getResponseBody()) {
                os.write(bytes);
            }
            return;
        }

        String name = target.getName().toLowerCase();
        String mime = "application/octet-stream";
        if (name.endsWith(".html")) mime = "text/html; charset=UTF-8";
        else if (name.endsWith(".js") || name.endsWith(".mjs")) mime = "application/javascript; charset=UTF-8";
        else if (name.endsWith(".css")) mime = "text/css; charset=UTF-8";
        else if (name.endsWith(".json")) mime = "application/json; charset=UTF-8";
        else if (name.endsWith(".svg")) mime = "image/svg+xml";
        else if (name.endsWith(".png")) mime = "image/png";
        else if (name.endsWith(".jpg") || name.endsWith(".jpeg")) mime = "image/jpeg";
        else if (name.endsWith(".webp")) mime = "image/webp";
        else if (name.endsWith(".ico")) mime = "image/x-icon";
        else if (name.endsWith(".woff2")) mime = "font/woff2";

        ex.getResponseHeaders().set("Content-Type", mime);
        if (reqPath.startsWith("/assets/") && !name.endsWith(".html")) {
            ex.getResponseHeaders().set("Cache-Control", "public, max-age=604800");
        }
        ex.sendResponseHeaders(200, target.length());
        try (OutputStream os = ex.getResponseBody(); FileInputStream fis = new FileInputStream(target)) {
            fis.transferTo(os);
        }
    }
}

