package app;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class TaskStore {
    private static final String FILE_NAME = "tasks.json";

    public static synchronized List<Task> loadTasks() {
        Path path = Paths.get(FILE_NAME);
        if (!Files.exists(path)) {
            return new ArrayList<>();
        }
        try {
            String json = Files.readString(path);
            return deserializeTasks(json);
        } catch (IOException e) {
            System.err.println("Error reading tasks file: " + e.getMessage());
            return new ArrayList<>();
        }
    }

    public static synchronized void saveTasks(List<Task> tasks) {
        Path path = Paths.get(FILE_NAME);
        try {
            String json = serializeTasks(tasks);
            Files.writeString(path, json);
        } catch (IOException e) {
            System.err.println("Error writing tasks file: " + e.getMessage());
        }
    }

    public static String serializeTasks(List<Task> tasks) {
        StringBuilder sb = new StringBuilder();
        sb.append("[\n");
        for (int i = 0; i < tasks.size(); i++) {
            Task task = tasks.get(i);
            sb.append("  {\n");
            sb.append("    \"id\": \"").append(escapeJson(task.getId())).append("\",\n");
            sb.append("    \"title\": \"").append(escapeJson(task.getTitle())).append("\",\n");
            sb.append("    \"description\": \"").append(escapeJson(task.getDescription())).append("\",\n");
            sb.append("    \"column\": \"").append(escapeJson(task.getColumn())).append("\",\n");
            sb.append("    \"priority\": \"").append(escapeJson(task.getPriority())).append("\",\n");
            sb.append("    \"dueDate\": \"").append(escapeJson(task.getDueDate())).append("\"\n");
            sb.append("  }");
            if (i < tasks.size() - 1) {
                sb.append(",");
            }
            sb.append("\n");
        }
        sb.append("]");
        return sb.toString();
    }

    public static List<Task> deserializeTasks(String json) {
        List<Task> tasks = new ArrayList<>();
        if (json == null || json.trim().isEmpty()) {
            return tasks;
        }

        // Clean up whitespace/newlines to simplify regex matching
        String cleanJson = json.trim();
        
        // Match { ... } blocks
        // We use a non-greedy regex to match object bounds.
        Pattern objectPattern = Pattern.compile("\\{[^{}]*\\}");
        Matcher matcher = objectPattern.matcher(cleanJson);
        
        while (matcher.find()) {
            String block = matcher.group();
            Task task = parseTaskBlock(block);
            if (task != null) {
                tasks.add(task);
            }
        }
        return tasks;
    }

    private static Task parseTaskBlock(String block) {
        String id = getJsonValue(block, "id");
        String title = getJsonValue(block, "title");
        String description = getJsonValue(block, "description");
        String column = getJsonValue(block, "column");
        String priority = getJsonValue(block, "priority");
        String dueDate = getJsonValue(block, "dueDate");

        if (id == null || title == null) {
            return null;
        }
        return new Task(id, title, description, column, priority, dueDate);
    }

    private static String getJsonValue(String block, String key) {
        // Pattern matches: "key" : "value" (accounting for escaped quotes inside value)
        String pattern = "\"" + key + "\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"";
        Pattern r = Pattern.compile(pattern);
        Matcher m = r.matcher(block);
        if (m.find()) {
            return unescapeJson(m.group(1));
        }
        return "";
    }

    private static String escapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\")
                .replace("\"", "\\\"")
                .replace("\n", "\\n")
                .replace("\r", "\\r")
                .replace("\t", "\\t");
    }

    private static String unescapeJson(String s) {
        if (s == null) return "";
        return s.replace("\\\\", "\\")
                .replace("\\\"", "\"")
                .replace("\\n", "\n")
                .replace("\\r", "\r")
                .replace("\\t", "\t");
    }
}
