package app;

public class Task {
    private String id;
    private String title;
    private String description;
    private String column; // "todo", "in_progress", "done"
    private String priority; // "low", "medium", "high"
    private String dueDate;

    public Task() {}

    public Task(String id, String title, String description, String column, String priority, String dueDate) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.column = column;
        this.priority = priority;
        this.dueDate = dueDate;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getColumn() {
        return column;
    }

    public void setColumn(String column) {
        this.column = column;
    }

    public String getPriority() {
        return priority;
    }

    public void setPriority(String priority) {
        this.priority = priority;
    }

    public String getDueDate() {
        return dueDate;
    }

    public void setDueDate(String dueDate) {
        this.dueDate = dueDate;
    }
}
