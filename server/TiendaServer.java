import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Servidor del laboratorio Tienda Calvillo (solo JDK, sin dependencias).
 * INTENCIONALMENTE inseguro: usar solo en localhost para practicar con Nikto.
 *
 * Ejecutar:  java src/TiendaServer.java [puerto]      (JDK 11+, por defecto 8080)
 */

public class TiendaServer {
    
    static Path ROOT;
    static final Map<String, String> MIME = Map.of(
        "html", "text/html; charset=utf-8", "css", "text/css", "js", "application/javascript",
        "txt", "text/plain; charset=utf-8", "bak", "application/octet-stream",
        "old", "application/octet-stream");
        
    public static void main(String[] args) throws IOException {
        String carpeta = args.length > 1 ? args[1] : "public_html";
        ROOT = Path.of(carpeta).toAbsolutePath().normalize();
        int port = args.length > 0 ? Integer.parseInt(args[0]) : 8080;
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", port), 0);
        server.createContext("/", TiendaServer::handle);
        server.start();
        System.out.println("Tienda Calvillo (laboratorio) en http://127.0.0.1:" + port);
    }

    static void handle(HttpExchange ex) throws IOException {
        // VULN 1: banner que revela tecnología y versión de Java
        ex.getResponseHeaders().set("Server", "TiendaCalvillo/1.0 (Java " + System.getProperty("java.version") + ")");
        ex.getResponseHeaders().set("X-Powered-By", "Java/" + System.getProperty("java.version") + " HttpServer");
        // VULN 2: no se envía ninguna cabecera de seguridad
        // (X-Frame-Options, X-Content-Type-Options, Content-Security-Policy, HSTS...)

        String uriPath = java.net.URLDecoder.decode(ex.getRequestURI().getPath(), StandardCharsets.UTF_8);
        Path target = ROOT.resolve("." + uriPath).normalize();
        if (!target.startsWith(ROOT) || !Files.exists(target)) {
            send(ex, 404, "text/html; charset=utf-8", "<h1>404 No encontrado</h1>".getBytes(StandardCharsets.UTF_8));
            return;
        }
        if (Files.isDirectory(target)) {
            Path index = target.resolve("index.html");
            if (Files.exists(index)) {
                send(ex, 200, MIME.get("html"), Files.readAllBytes(index));
            } else {
                // VULN 3: directory listing habilitado
                send(ex, 200, MIME.get("html"), listing(uriPath, target).getBytes(StandardCharsets.UTF_8));
            }
            return;
        }
        String name = target.getFileName().toString();
        String ext = name.contains(".") ? name.substring(name.lastIndexOf('.') + 1) : "";
        // VULN 4: los respaldos (.bak, .old) dentro de public/ se sirven sin restricción
        send(ex, 200, MIME.getOrDefault(ext, "application/octet-stream"), Files.readAllBytes(target));
    }

    static String listing(String uriPath, Path dir) throws IOException {
        if (!uriPath.endsWith("/")) uriPath += "/";
        StringBuilder sb = new StringBuilder("<html><head><title>Index of " + uriPath + "</title></head><body><h1>Index of "
            + uriPath + "</h1><ul>");
        if (!uriPath.equals("/")) sb.append("<li><a href=\"../\">../</a></li>");
        try (Stream<Path> s = Files.list(dir)) {
            s.sorted().forEach(p -> {
                String n = p.getFileName() + (Files.isDirectory(p) ? "/" : "");
                sb.append("<li><a href=\"").append(n).append("\">").append(n).append("</a></li>");
            });
        }
        return sb.append("</ul></body></html>").toString();
    }

    static void send(HttpExchange ex, int code, String type, byte[] body) throws IOException {
        ex.getResponseHeaders().set("Content-Type", type);
        ex.sendResponseHeaders(code, ex.getRequestMethod().equals("HEAD") ? -1 : body.length);
        if (!ex.getRequestMethod().equals("HEAD")) {
            try (OutputStream os = ex.getResponseBody()) { os.write(body); }
        }
        ex.close();
    }
}
