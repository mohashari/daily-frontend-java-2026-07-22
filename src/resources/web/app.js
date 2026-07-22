// ==========================================
// JDEVBOX STATE & APPLICATION MAIN ENTRY
// ==========================================

const AppState = {
    currentTab: 'dashboard',
    tasks: [],
    actionsCount: 0,
    theme: 'dark',
    activeTaskId: null
};

// API Base URLs
const API_TASKS = '/api/tasks';
const API_HASH = '/api/hash';
const API_UUID = '/api/uuid';

// Document ready entry
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    setupRouting();
    setupClock();
    setupTheme();
    setupKanban();
    setupJsonTools();
    setupMarkdownEditor();
    setupDevSandbox();
    
    // Initial fetch of tasks from Java API backend
    fetchTasks();
    incrementAction();
}

// Increment user actions logged
function incrementAction() {
    AppState.actionsCount++;
    document.getElementById('stats-actions').textContent = AppState.actionsCount;
}

// Set connection status indicator
function setStatus(online) {
    const dot = document.querySelector('.status-dot');
    const text = document.getElementById('connection-text');
    if (online) {
        dot.className = 'status-dot online';
        text.textContent = 'Connected';
    } else {
        dot.className = 'status-dot offline';
        text.textContent = 'Disconnected';
    }
}

// ==========================================
// THEME & ROUTING ENGINE
// ==========================================

function setupTheme() {
    const savedTheme = localStorage.getItem('theme') || 'dark';
    setTheme(savedTheme);

    const themeToggle = document.getElementById('theme-toggle');
    themeToggle.addEventListener('click', () => {
        const nextTheme = AppState.theme === 'dark' ? 'light' : 'dark';
        setTheme(nextTheme);
        incrementAction();
    });
}

function setTheme(theme) {
    AppState.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);

    const themeToggle = document.getElementById('theme-toggle');
    if (theme === 'dark') {
        themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i> <span>Light Mode</span>';
    } else {
        themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i> <span>Dark Mode</span>';
    }
}

function setupRouting() {
    const navItems = document.querySelectorAll('.nav-item');
    const viewTitle = document.getElementById('current-view-title');
    const viewDesc = document.getElementById('current-view-desc');

    const routeHeaders = {
        dashboard: { title: 'Dashboard', desc: 'Overview of your workspace, tasks and utilities.' },
        kanban: { title: 'Kanban Board', desc: 'Visualize your developer workflow, drag-and-drop tasks, and track statuses.' },
        json: { title: 'JSON Utilities', desc: 'Format, validate, minify, and color-code JSON structures.' },
        markdown: { title: 'Markdown Workspace', desc: 'Live side-by-side editing, formatting, and file exports.' },
        sandbox: { title: 'Developer Sandbox', desc: 'Run cryptographic digests, key generators, timestamps, and conversions.' }
    };

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetTab = item.getAttribute('data-tab');
            switchTab(targetTab);
        });
    });

    // Dashboard Quick Action Buttons routing
    document.querySelector('[data-action="new-task"]').addEventListener('click', () => {
        switchTab('kanban');
        openTaskModal();
    });
    document.querySelector('[data-action="go-json"]').addEventListener('click', () => switchTab('json'));
    document.querySelector('[data-action="gen-uuid"]').addEventListener('click', () => {
        switchTab('sandbox');
        document.getElementById('btn-uuid-generate').click();
    });
    document.querySelector('[data-action="new-md"]').addEventListener('click', () => switchTab('markdown'));
    document.querySelector('[data-action="view-board"]').addEventListener('click', () => switchTab('kanban'));
}

function switchTab(tabId) {
    if (AppState.currentTab === tabId) return;

    // Toggle nav active classes
    document.querySelectorAll('.nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === tabId);
    });

    // Toggle section active classes
    document.querySelectorAll('.tab-content').forEach(section => {
        section.classList.toggle('active', section.id === `tab-${tabId}`);
    });

    // Update Header Text
    const routeHeaders = {
        dashboard: { title: 'Dashboard', desc: 'Overview of your workspace, tasks and utilities.' },
        kanban: { title: 'Kanban Board', desc: 'Visualize your developer workflow, drag-and-drop tasks, and track statuses.' },
        json: { title: 'JSON Utilities', desc: 'Format, validate, minify, and color-code JSON structures.' },
        markdown: { title: 'Markdown Workspace', desc: 'Live side-by-side editing, formatting, and file exports.' },
        sandbox: { title: 'Developer Sandbox', desc: 'Run cryptographic digests, key generators, timestamps, and conversions.' }
    };

    const headerText = routeHeaders[tabId];
    if (headerText) {
        document.getElementById('current-view-title').textContent = headerText.title;
        document.getElementById('current-view-desc').textContent = headerText.desc;
    }

    AppState.currentTab = tabId;
    incrementAction();
}

function setupClock() {
    const clockElement = document.getElementById('header-clock');
    const updateTime = () => {
        const now = new Date();
        clockElement.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };
    updateTime();
    setInterval(updateTime, 1000);
}

// ==========================================
// KANBAN BOARD SYSTEM
// ==========================================

function setupKanban() {
    const addTaskBtn = document.getElementById('btn-add-task');
    const modalCloseBtn = document.getElementById('btn-modal-close');
    const modalCancelBtn = document.getElementById('btn-modal-cancel');
    const modalSaveBtn = document.getElementById('btn-modal-save');
    const searchInput = document.getElementById('board-search');

    addTaskBtn.addEventListener('click', () => openTaskModal());
    modalCloseBtn.addEventListener('click', closeTaskModal);
    modalCancelBtn.addEventListener('click', closeTaskModal);
    modalSaveBtn.addEventListener('click', saveTask);
    
    // Live Board search filtering
    searchInput.addEventListener('input', (e) => {
        filterTasks(e.target.value);
    });

    // HTML5 Drag and Drop Handlers for columns
    const columns = document.querySelectorAll('.kanban-column');
    columns.forEach(column => {
        column.addEventListener('dragover', dragOver);
        column.addEventListener('dragenter', dragEnter);
        column.addEventListener('dragleave', dragLeave);
        column.addEventListener('drop', dragDrop);
    });
}

// Fetch Tasks from Java API Backend
function fetchTasks() {
    fetch(API_TASKS)
        .then(res => {
            if (!res.ok) throw new Error("API Offline");
            return res.json();
        })
        .then(data => {
            AppState.tasks = data || [];
            renderTasks();
            setStatus(true);
        })
        .catch(err => {
            console.error("Backend offline. JDevBox is running in offline mode.", err);
            setStatus(false);
            // Fallback load from memory/localStorage for robust sandbox behavior
            const savedTasks = localStorage.getItem('local_tasks');
            if (savedTasks) {
                AppState.tasks = JSON.parse(savedTasks);
                renderTasks();
            }
        });
}

// Save Tasks list back to Java API Backend
function saveTasksBackend() {
    // Write local storage sync as fallback
    localStorage.setItem('local_tasks', JSON.stringify(AppState.tasks));

    fetch(API_TASKS, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(AppState.tasks)
    })
    .then(res => {
        if (!res.ok) throw new Error("Backend save failed");
        setStatus(true);
    })
    .catch(err => {
        console.error("Failed to sync tasks with backend.", err);
        setStatus(false);
    });
}

function renderTasks() {
    const listTodo = document.getElementById('list-todo');
    const listInProgress = document.getElementById('list-in_progress');
    const listDone = document.getElementById('list-done');

    // Clear previous elements
    listTodo.innerHTML = '';
    listInProgress.innerHTML = '';
    listDone.innerHTML = '';

    let todoCount = 0;
    let progressCount = 0;
    let doneCount = 0;

    // Sort tasks (e.g. priority order or title order)
    AppState.tasks.forEach(task => {
        const card = createTaskCardElement(task);
        if (task.column === 'todo') {
            listTodo.appendChild(card);
            todoCount++;
        } else if (task.column === 'in_progress') {
            listInProgress.appendChild(card);
            progressCount++;
        } else if (task.column === 'done') {
            listDone.appendChild(card);
            doneCount++;
        }
    });

    // Update numbers
    document.getElementById('count-todo').textContent = todoCount;
    document.getElementById('count-in_progress').textContent = progressCount;
    document.getElementById('count-done').textContent = doneCount;
    document.getElementById('stats-tasks').textContent = todoCount + progressCount;

    // Render Recent tasks widget on Dashboard
    renderDashboardTasksWidget();
}

function createTaskCardElement(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.setAttribute('draggable', 'true');
    card.setAttribute('data-id', task.id);
    
    // Drag events
    card.addEventListener('dragstart', dragStart);
    card.addEventListener('dragend', dragEnd);

    // Format priority
    const priorityClass = `pri-${task.priority}`;
    
    card.innerHTML = `
        <div class="task-card-header">
            <span class="priority-indicator ${priorityClass}">${task.priority}</span>
            <div class="task-card-title">${escapeHTML(task.title)}</div>
        </div>
        ${task.description ? `<div class="task-card-desc">${escapeHTML(task.description)}</div>` : ''}
        <div class="task-card-footer">
            <span class="task-card-due">
                <i class="fa-regular fa-calendar"></i>
                <span>${task.dueDate ? task.dueDate : 'No Date'}</span>
            </span>
            <div class="task-actions">
                <button class="task-action-btn edit" onclick="editTask('${task.id}')" title="Edit Task">
                    <i class="fa-solid fa-pen"></i>
                </button>
                <button class="task-action-btn delete" onclick="deleteTask('${task.id}')" title="Delete Task">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
        </div>
    `;

    return card;
}

// Drag & Drop Functionality
let dragTargetCard = null;

function dragStart(e) {
    dragTargetCard = this;
    setTimeout(() => this.classList.add('dragging'), 0);
}

function dragEnd() {
    this.classList.remove('dragging');
    dragTargetCard = null;
}

function dragOver(e) {
    e.preventDefault();
}

function dragEnter(e) {
    e.preventDefault();
    this.classList.add('drag-over');
}

function dragLeave() {
    this.classList.remove('drag-over');
}

function dragDrop() {
    this.classList.remove('drag-over');
    if (!dragTargetCard) return;

    const taskId = dragTargetCard.getAttribute('data-id');
    const newColumn = this.getAttribute('data-column');

    // Update column in state
    const task = AppState.tasks.find(t => t.id === taskId);
    if (task && task.column !== newColumn) {
        task.column = newColumn;
        renderTasks();
        saveTasksBackend();
        incrementAction();
    }
}

// Filtering tasks in real time
function filterTasks(query) {
    const cleanQuery = query.toLowerCase().trim();
    const cards = document.querySelectorAll('.task-card');

    cards.forEach(card => {
        const id = card.getAttribute('data-id');
        const task = AppState.tasks.find(t => t.id === id);
        if (!task) return;

        const matches = task.title.toLowerCase().includes(cleanQuery) || 
                        task.description.toLowerCase().includes(cleanQuery);
        
        card.style.display = matches ? 'block' : 'none';
    });
}

// Modals CRUD management
function openTaskModal(taskId = null) {
    const modal = document.getElementById('task-modal');
    const titleInput = document.getElementById('task-title');
    const descInput = document.getElementById('task-desc');
    const prioritySelect = document.getElementById('task-priority');
    const dueInput = document.getElementById('task-due');
    const modalTitle = document.getElementById('modal-title');
    const taskIdHidden = document.getElementById('task-id');
    const taskColHidden = document.getElementById('task-column');

    modal.classList.remove('hidden');
    titleInput.focus();

    if (taskId) {
        // Edit mode
        const task = AppState.tasks.find(t => t.id === taskId);
        modalTitle.textContent = "Edit Kanban Task";
        taskIdHidden.value = task.id;
        taskColHidden.value = task.column;
        titleInput.value = task.title;
        descInput.value = task.description;
        prioritySelect.value = task.priority;
        dueInput.value = task.dueDate;
    } else {
        // Add mode
        modalTitle.textContent = "New Kanban Task";
        taskIdHidden.value = '';
        taskColHidden.value = 'todo';
        titleInput.value = '';
        descInput.value = '';
        prioritySelect.value = 'medium';
        
        // Default due date to today
        const today = new Date().toISOString().split('T')[0];
        dueInput.value = today;
    }
}

function closeTaskModal() {
    document.getElementById('task-modal').classList.add('hidden');
}

function saveTask() {
    const idInput = document.getElementById('task-id').value;
    const colInput = document.getElementById('task-column').value;
    const title = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-desc').value.trim();
    const priority = document.getElementById('task-priority').value;
    const dueDate = document.getElementById('task-due').value;

    if (!title) {
        alert("Task title is required.");
        return;
    }

    if (idInput) {
        // Update existing task
        const index = AppState.tasks.findIndex(t => t.id === idInput);
        if (index !== -1) {
            AppState.tasks[index] = { id: idInput, title, description, column: colInput, priority, dueDate };
        }
    } else {
        // Create new task
        const id = 'task_' + Math.random().toString(36).substr(2, 9);
        AppState.tasks.push({ id, title, description, column: 'todo', priority, dueDate });
    }

    renderTasks();
    saveTasksBackend();
    closeTaskModal();
    incrementAction();
}

window.editTask = function(taskId) {
    openTaskModal(taskId);
};

window.deleteTask = function(taskId) {
    if (confirm("Are you sure you want to delete this task?")) {
        AppState.tasks = AppState.tasks.filter(t => t.id !== taskId);
        renderTasks();
        saveTasksBackend();
        incrementAction();
    }
};

// Render Dashboard tasks overview
function renderDashboardTasksWidget() {
    const container = document.getElementById('recent-tasks-container');
    const todoTasks = AppState.tasks.filter(t => t.column !== 'done');
    
    if (todoTasks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-list-check"></i>
                <p>All tasks completed or board empty. Awesome job!</p>
            </div>
        `;
        return;
    }

    container.innerHTML = '';
    // Show top 4 active tasks
    todoTasks.slice(0, 4).forEach(task => {
        const row = document.createElement('div');
        row.className = 'dash-task-row';
        row.innerHTML = `
            <div class="dash-task-title">${escapeHTML(task.title)}</div>
            <div style="display:flex; gap: 8px; align-items:center;">
                <span class="priority-indicator pri-${task.priority}">${task.priority}</span>
                <span class="dash-task-col">${task.column.replace('_', ' ')}</span>
            </div>
        `;
        container.appendChild(row);
    });
}

// ==========================================
// JSON FORMATTER & VALIDATOR
// ==========================================

function setupJsonTools() {
    const input = document.getElementById('json-input');
    const output = document.getElementById('json-output');
    const btnFormat = document.getElementById('btn-json-format');
    const btnMinify = document.getElementById('btn-json-minify');
    const btnValidate = document.getElementById('btn-json-validate');
    const btnClear = document.getElementById('btn-json-clear');
    const btnCopy = document.getElementById('btn-json-copy');
    const banner = document.getElementById('json-feedback-message');

    btnFormat.addEventListener('click', () => {
        const raw = input.value.trim();
        if (!raw) return;
        try {
            const parsed = JSON.parse(raw);
            const formatted = JSON.stringify(parsed, null, 2);
            output.innerHTML = syntaxHighlightJson(formatted);
            showBanner(true, "JSON formatted and validated successfully!");
            incrementAction();
        } catch (e) {
            output.textContent = e.message;
            showBanner(false, "Invalid JSON: " + e.message);
        }
    });

    btnMinify.addEventListener('click', () => {
        const raw = input.value.trim();
        if (!raw) return;
        try {
            const parsed = JSON.parse(raw);
            const minified = JSON.stringify(parsed);
            output.innerHTML = syntaxHighlightJson(minified);
            showBanner(true, "JSON minified successfully!");
            incrementAction();
        } catch (e) {
            output.textContent = e.message;
            showBanner(false, "Invalid JSON: " + e.message);
        }
    });

    btnValidate.addEventListener('click', () => {
        const raw = input.value.trim();
        if (!raw) {
            showBanner(false, "Please enter some JSON content to validate.");
            return;
        }
        try {
            JSON.parse(raw);
            showBanner(true, "JSON structure is valid!");
            incrementAction();
        } catch (e) {
            showBanner(false, "JSON Syntax Error: " + e.message);
        }
    });

    btnClear.addEventListener('click', () => {
        input.value = '';
        output.textContent = 'Output will appear here...';
        banner.className = 'feedback-banner hidden';
        incrementAction();
    });

    btnCopy.addEventListener('click', () => {
        const outputText = output.innerText;
        if (!outputText || outputText === 'Output will appear here...') return;
        navigator.clipboard.writeText(outputText).then(() => {
            alert("Copied JSON output to clipboard!");
            incrementAction();
        });
    });

    function showBanner(valid, message) {
        banner.classList.remove('hidden');
        banner.className = valid ? 'feedback-banner valid' : 'feedback-banner invalid';
        banner.innerHTML = `<i class="fa-solid ${valid ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i><span>${message}</span>`;
    }
}

// Regex JSON Syntax Highlighter
function syntaxHighlightJson(jsonString) {
    if (typeof jsonString !== 'string') {
        jsonString = JSON.stringify(jsonString, undefined, 2);
    }
    jsonString = jsonString.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return jsonString.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g, function (match) {
        let cls = 'json-number';
        if (/^"/.test(match)) {
            if (/:$/.test(match)) {
                cls = 'json-key';
            } else {
                cls = 'json-string';
            }
        } else if (/true|false/.test(match)) {
            cls = 'json-boolean';
        } else if (/null/.test(match)) {
            cls = 'json-null';
        }
        return '<span class="' + cls + '">' + match + '</span>';
    });
}

// ==========================================
// MARKDOWN LIVE EDITOR
// ==========================================

function setupMarkdownEditor() {
    const mdInput = document.getElementById('markdown-input');
    const mdPreview = document.getElementById('markdown-preview');
    const btnCopyHtml = document.getElementById('btn-md-copy-html');
    const btnDownload = document.getElementById('btn-md-download');

    const render = () => {
        const text = mdInput.value;
        if (window.marked && window.marked.parse) {
            mdPreview.innerHTML = window.marked.parse(text);
        } else {
            // Safe fallback
            mdPreview.innerHTML = text.replace(/\n/g, '<br>')
                                     .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                                     .replace(/\*(.*?)\*/g, '<em>$1</em>');
        }
    };

    // Live binding
    mdInput.addEventListener('input', render);
    render(); // Initial run

    // Toolbars listeners
    const toolbarButtons = document.querySelectorAll('.toolbar-btn');
    toolbarButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const syntax = btn.getAttribute('data-syntax');
            insertMarkdownSyntax(mdInput, syntax);
            render();
            incrementAction();
        });
    });

    btnCopyHtml.addEventListener('click', () => {
        const html = mdPreview.innerHTML;
        navigator.clipboard.writeText(html).then(() => {
            alert("Copied rendered HTML code to clipboard!");
            incrementAction();
        });
    });

    btnDownload.addEventListener('click', () => {
        const markdown = mdInput.value;
        const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'JDevBox_Draft_' + new Date().toISOString().slice(0, 10) + '.md';
        link.click();
        URL.revokeObjectURL(url);
        incrementAction();
    });
}

function insertMarkdownSyntax(textarea, syntax) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;
    const selectedText = text.substring(start, end);
    let replacement = '';

    switch (syntax) {
        case 'bold':
            replacement = `**${selectedText || 'bold text'}**`;
            break;
        case 'italic':
            replacement = `*${selectedText || 'italic text'}*`;
            break;
        case 'header':
            replacement = `\n### ${selectedText || 'Heading'}\n`;
            break;
        case 'link':
            replacement = `[${selectedText || 'Link Title'}](https://example.com)`;
            break;
        case 'code':
            replacement = `\n\`\`\`javascript\n${selectedText || '// Code Block'}\n\`\`\`\n`;
            break;
        case 'quote':
            replacement = `\n> ${selectedText || 'Blockquote message'}\n`;
            break;
        case 'ul':
            replacement = `\n* ${selectedText || 'List item'}`;
            break;
        case 'ol':
            replacement = `\n1. ${selectedText || 'List item'}`;
            break;
    }

    textarea.value = text.substring(0, start) + replacement + text.substring(end);
    textarea.focus();
    textarea.selectionStart = start + replacement.length;
    textarea.selectionEnd = start + replacement.length;
}

// ==========================================
// DEVELOPER SANDBOX OPERATIONS
// ==========================================

function setupDevSandbox() {
    // 1. UUID Generator
    const btnUuid = document.getElementById('btn-uuid-generate');
    const uuidOut = document.getElementById('uuid-output');
    const btnUuidCopy = document.getElementById('btn-uuid-copy');

    btnUuid.addEventListener('click', () => {
        fetch(API_UUID)
            .then(res => {
                if (!res.ok) throw new Error();
                return res.json();
            })
            .then(data => {
                uuidOut.value = data.uuid;
                setStatus(true);
            })
            .catch(() => {
                // Client-side fallback UUID if server fails
                uuidOut.value = crypto.randomUUID();
                setStatus(false);
            })
            .finally(() => {
                incrementAction();
            });
    });

    btnUuidCopy.addEventListener('click', () => {
        if (!uuidOut.value) return;
        navigator.clipboard.writeText(uuidOut.value).then(() => {
            alert("UUID copied!");
            incrementAction();
        });
    });

    // 2. Hash Cryptography Generator
    const btnHash = document.getElementById('btn-hash-generate');
    const hashText = document.getElementById('hash-text');
    const hashAlgo = document.getElementById('hash-algo');
    const hashOut = document.getElementById('hash-output');
    const btnHashCopy = document.getElementById('btn-hash-copy');

    btnHash.addEventListener('click', () => {
        const text = hashText.value;
        const algo = hashAlgo.value;
        if (!text) {
            alert("Please enter text to hash.");
            return;
        }

        fetch(API_HASH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text, algo })
        })
        .then(res => {
            if (!res.ok) throw new Error();
            return res.json();
        })
        .then(data => {
            hashOut.value = data.hash;
            setStatus(true);
        })
        .catch(async () => {
            setStatus(false);
            // Client side fallback hashing using SubtleCrypto
            try {
                const utf8 = new TextEncoder().encode(text);
                // Standard subtlycrypto names format: SHA-256, SHA-512, SHA-1 (MD5 is unsupported in web cryptography API)
                let browserAlgo = algo;
                if (algo === 'MD5') {
                    hashOut.value = "MD5 hashing requires connection to Java backend.";
                    return;
                }
                const hashBuffer = await crypto.subtle.digest(browserAlgo, utf8);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                hashOut.value = hashHex;
            } catch (e) {
                hashOut.value = "Error generating hash.";
            }
        })
        .finally(() => {
            incrementAction();
        });
    });

    btnHashCopy.addEventListener('click', () => {
        if (!hashOut.value) return;
        navigator.clipboard.writeText(hashOut.value).then(() => {
            alert("Hash copied!");
            incrementAction();
        });
    });

    // 3. Text Encoder & Decoder
    const encText = document.getElementById('enc-text');
    const encOut = document.getElementById('enc-output');
    const encCopyBtn = document.getElementById('btn-enc-copy');

    document.getElementById('btn-enc-b64').addEventListener('click', () => {
        try {
            encOut.value = btoa(unescape(encodeURIComponent(encText.value)));
            incrementAction();
        } catch (e) {
            encOut.value = "Error encoding Base64.";
        }
    });

    document.getElementById('btn-dec-b64').addEventListener('click', () => {
        try {
            encOut.value = decodeURIComponent(escape(atob(encText.value)));
            incrementAction();
        } catch (e) {
            encOut.value = "Invalid Base64 string.";
        }
    });

    document.getElementById('btn-enc-url').addEventListener('click', () => {
        encOut.value = encodeURIComponent(encText.value);
        incrementAction();
    });

    document.getElementById('btn-dec-url').addEventListener('click', () => {
        try {
            encOut.value = decodeURIComponent(encText.value);
            incrementAction();
        } catch (e) {
            encOut.value = "Invalid URL encoding.";
        }
    });

    encCopyBtn.addEventListener('click', () => {
        if (!encOut.value) return;
        navigator.clipboard.writeText(encOut.value).then(() => {
            alert("Encoded/Decoded content copied!");
            incrementAction();
        });
    });

    // 4. Epoch Time Converter
    const currentEpochVal = document.getElementById('current-epoch-val');
    const epochInput = document.getElementById('epoch-input');
    const epochDateOutput = document.getElementById('epoch-date-output');
    const dateInput = document.getElementById('date-input');
    const dateEpochOutput = document.getElementById('epoch-timestamp-output');

    // Live update current epoch counter
    const updateEpoch = () => {
        currentEpochVal.textContent = Math.floor(Date.now() / 1000);
    };
    updateEpoch();
    setInterval(updateEpoch, 1000);

    document.getElementById('btn-epoch-current-copy').addEventListener('click', () => {
        navigator.clipboard.writeText(currentEpochVal.textContent).then(() => {
            alert("Current UNIX epoch copied!");
            incrementAction();
        });
    });

    document.getElementById('btn-epoch-to-date').addEventListener('click', () => {
        const val = parseInt(epochInput.value.trim());
        if (isNaN(val)) {
            epochDateOutput.textContent = "Invalid unix timestamp";
            return;
        }
        // Multiply by 1000 to convert seconds to ms
        const d = new Date(val * 1000);
        epochDateOutput.textContent = d.toUTCString() + " / " + d.toLocaleString();
        incrementAction();
    });

    document.getElementById('btn-date-to-epoch').addEventListener('click', () => {
        const val = dateInput.value.trim();
        if (!val) {
            dateEpochOutput.textContent = "Please specify a date";
            return;
        }
        const d = new Date(val);
        if (isNaN(d.getTime())) {
            dateEpochOutput.textContent = "Invalid Date Format";
            return;
        }
        dateEpochOutput.textContent = Math.floor(d.getTime() / 1000) + " (seconds)";
        incrementAction();
    });
}

// ==========================================
// STRIP HTML HELPER
// ==========================================

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/&/g, "&amp;")
              .replace(/</g, "&lt;")
              .replace(/>/g, "&gt;")
              .replace(/"/g, "&quot;")
              .replace(/'/g, "&#039;");
}
