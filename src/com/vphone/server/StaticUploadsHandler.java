package com.vphone.server;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.vphone.util.HttpUtils;
import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.OutputStream;

public class StaticUploadsHandler implements HttpHandler {

    @Override
    public void handle(HttpExchange ex) throws IOException {
        HttpUtils.addCorsHeaders(ex);
        String path = ex.getRequestURI().getPath();
        String filename = path.replace("/uploads/", "");
        File file = new File("web/uploads", filename);
        if (!file.exists()) {
            file = new File("public/uploads", filename);
        }

        if (!file.exists() || file.isDirectory()) {
            ex.sendResponseHeaders(404, -1);
            return;
        }

        String mime = "application/octet-stream";
        if (filename.endsWith(".jpg") || filename.endsWith(".jpeg")) mime = "image/jpeg";
        else if (filename.endsWith(".png")) mime = "image/png";
        else if (filename.endsWith(".webp")) mime = "image/webp";
        else if (filename.endsWith(".mp4")) mime = "video/mp4";

        ex.getResponseHeaders().set("Content-Type", mime);
        ex.sendResponseHeaders(200, file.length());
        try (OutputStream os = ex.getResponseBody(); FileInputStream fis = new FileInputStream(file)) {
            fis.transferTo(os);
        }
    }
}

