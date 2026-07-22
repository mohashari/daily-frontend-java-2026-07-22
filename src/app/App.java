package app;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.List;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class App {
    private static final int PORT = 8080;

    public static void main(String[] args) {
        try {
            HttpServer server = HttpServer.create(new InetSocketAddress(PORT), 0);

            // Register handlers
            server.createContext("/api/tasks", new TasksHandler());
            server.createContext("/api/hash", new HashHandler());
            server.createContext("/api/uuid", new UuidHandler());
            server.createContext("/", new StaticFileHandler());

            server.setExecutor(null); // Default executor
            server.start();

            System.out.println("==================================================");
            System.out.println("   JDevBox Backend Server started successfully!   ");
            System.out.println("   Frontend UI available at: http://localhost:" + PORT);
            System.out.println("==================================================");
        } catch (IOException e) {
            System.err.println("Fatal: Failed to start web server on port " + PORT);
            e.printStackTrace();
            System.exit(1);
        }
    }

    static class StaticFileHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/")) {
                path = "/index.html";
            }

            // Path lookup order:
            // 1. Filesystem: src/resources/web/ + path
            // 2. Classpath resource: /web/ + path
            // 3. Fallback to /index.html for SPA routing
            File file = new File("src/resources/web" + path);
            byte[] content;
            String mimeType;

            if (file.exists() && !file.isDirectory()) {
                content = Files.readAllBytes(file.toPath());
                mimeType = getMimeType(path);
            } else {
                try (InputStream is = App.class.getResourceAsStream("/web" + path)) {
                    if (is != null) {
                        content = is.readAllBytes();
                        mimeType = getMimeType(path);
                    } else {
                        // Fallback to index.html if file doesn't exist
                        if (!path.equals("/index.html")) {
                            handleSpaFallback(exchange);
                            return;
                        }
                        sendError(exchange, 404, "404 File Not Found");
                        return;
                    }
                }
            }

            sendResponse(exchange, 200, mimeType, content);
        }

        private void handleSpaFallback(HttpExchange exchange) throws IOException {
            File indexFile = new File("src/resources/web/index.html");
            byte[] content;
            if (indexFile.exists()) {
                content = Files.readAllBytes(indexFile.toPath());
            } else {
                try (InputStream is = App.class.getResourceAsStream("/web/index.html")) {
                    if (is != null) {
                        content = is.readAllBytes();
                    } else {
                        sendError(exchange, 404, "Index file not found");
                        return;
                    }
                }
            }
            sendResponse(exchange, 200, "text/html; charset=utf-8", content);
        }
    }

    static class TasksHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String method = exchange.getRequestMethod();
            setCorsHeaders(exchange);

            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if ("GET".equalsIgnoreCase(method)) {
                List<Task> tasks = TaskStore.loadTasks();
                String json = TaskStore.serializeTasks(tasks);
                byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
                sendResponse(exchange, 200, "application/json; charset=utf-8", bytes);
            } else if ("POST".equalsIgnoreCase(method)) {
                String body = readRequestBody(exchange);
                List<Task> tasks = TaskStore.deserializeTasks(body);
                TaskStore.saveTasks(tasks);
                String jsonResponse = "{\"status\":\"success\",\"count\":" + tasks.size() + "}";
                byte[] bytes = jsonResponse.getBytes(StandardCharsets.UTF_8);
                sendResponse(exchange, 200, "application/json; charset=utf-8", bytes);
            } else {
                sendError(exchange, 405, "Method Not Allowed");
            }
        }
    }

    static class HashHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String method = exchange.getRequestMethod();
            setCorsHeaders(exchange);

            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if ("POST".equalsIgnoreCase(method)) {
                String body = readRequestBody(exchange);
                String text = getJsonValue(body, "text");
                String algo = getJsonValue(body, "algo");

                if (text.isEmpty() || algo.isEmpty()) {
                    sendError(exchange, 400, "Bad Request: Missing 'text' or 'algo'");
                    return;
                }

                try {
                    MessageDigest digest = MessageDigest.getInstance(algo);
                    byte[] encodedhash = digest.digest(text.getBytes(StandardCharsets.UTF_8));
                    String hashStr = bytesToHex(encodedhash);

                    String responseJson = "{\"hash\":\"" + hashStr + "\"}";
                    byte[] bytes = responseJson.getBytes(StandardCharsets.UTF_8);
                    sendResponse(exchange, 200, "application/json; charset=utf-8", bytes);
                } catch (NoSuchAlgorithmException e) {
                    sendError(exchange, 400, "Unsupported hashing algorithm: " + algo);
                }
            } else {
                sendError(exchange, 405, "Method Not Allowed");
            }
        }
    }

    static class UuidHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String method = exchange.getRequestMethod();
            setCorsHeaders(exchange);

            if ("OPTIONS".equalsIgnoreCase(method)) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if ("GET".equalsIgnoreCase(method)) {
                String uuid = UUID.randomUUID().toString();
                String responseJson = "{\"uuid\":\"" + uuid + "\"}";
                byte[] bytes = responseJson.getBytes(StandardCharsets.UTF_8);
                sendResponse(exchange, 200, "application/json; charset=utf-8", bytes);
            } else {
                sendError(exchange, 405, "Method Not Allowed");
            }
        }
    }

    // --- Helper Methods ---

    private static void setCorsHeaders(HttpExchange exchange) {
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type,Authorization");
    }

    private static String readRequestBody(HttpExchange exchange) throws IOException {
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(exchange.getRequestBody(), StandardCharsets.UTF_8))) {
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            return sb.toString();
        }
    }

    private static void sendResponse(HttpExchange exchange, int status, String mimeType, byte[] content) throws IOException {
        exchange.getResponseHeaders().set("Content-Type", mimeType);
        exchange.sendResponseHeaders(status, content.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(content);
        }
    }

    private static void sendError(HttpExchange exchange, int status, String message) throws IOException {
        String json = "{\"error\":\"" + message.replace("\"", "\\\"") + "\"}";
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        sendResponse(exchange, status, "application/json; charset=utf-8", bytes);
    }

    private static String getMimeType(String path) {
        if (path.endsWith(".html")) return "text/html; charset=utf-8";
        if (path.endsWith(".css")) return "text/css; charset=utf-8";
        if (path.endsWith(".js")) return "application/javascript; charset=utf-8";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "image/jpeg";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    private static String getJsonValue(String block, String key) {
        String pattern = "\"" + key + "\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"";
        Pattern r = Pattern.compile(pattern);
        Matcher m = r.matcher(block);
        if (m.find()) {
            return unescapeJson(m.group(1));
        }
        return "";
    }

    private static String unescapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\\\", "\\")
                .replace("\\\"", "\"")
                .replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t");
    }

    private static String bytesToHex(byte[] hash) {
        StringBuilder hexString = new StringBuilder(2 * hash.length);
        for (byte b : hash) {
            String hex = Integer.toHexString(0xff & b);
            if (hex.length() == 1) {
                hexString.append('0');
            }
            hexString.append(hex);
        }
        return hexString.toString();
    }
}
