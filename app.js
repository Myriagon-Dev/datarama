// ============================================================================
// DATARAMA - Universal Data Storage Editor
// ============================================================================

class DataEditor {
    constructor() {
        this.data = null;
        this.currentFormat = 'json';
        this.exportFormat = 'json';
        this.editingPath = null;
        this.editingAction = null;

        this.initializeElements();
        this.attachEventListeners();
        this.showStatus('Ready to parse data');
    }

    initializeElements() {
        this.elements = {
            formatSelect: document.getElementById('format-select'),
            exportFormat: document.getElementById('export-format'),
            inputArea: document.getElementById('input-area'),
            treeView: document.getElementById('tree-view'),
            outputArea: document.getElementById('output-area'),
            statusBar: document.getElementById('status-bar'),
            parseBtn: document.getElementById('parse-btn'),
            exportBtn: document.getElementById('export-btn'),
            clearBtn: document.getElementById('clear-btn'),
            loadSampleBtn: document.getElementById('load-sample-btn'),
            copyOutputBtn: document.getElementById('copy-output-btn'),
            expandAllBtn: document.getElementById('expand-all-btn'),
            collapseAllBtn: document.getElementById('collapse-all-btn'),
            modal: document.getElementById('edit-modal'),
            modalTitle: document.getElementById('modal-title'),
            editKey: document.getElementById('edit-key'),
            editValue: document.getElementById('edit-value'),
            editType: document.getElementById('edit-type'),
            modalSaveBtn: document.getElementById('modal-save-btn'),
            modalCancelBtn: document.getElementById('modal-cancel-btn')
        };
    }

    attachEventListeners() {
        this.elements.parseBtn.addEventListener('click', () => this.parseInput());
        this.elements.exportBtn.addEventListener('click', () => this.exportData());
        this.elements.clearBtn.addEventListener('click', () => this.clearAll());
        this.elements.loadSampleBtn.addEventListener('click', () => this.loadSample());
        this.elements.copyOutputBtn.addEventListener('click', () => this.copyOutput());
        this.elements.expandAllBtn.addEventListener('click', () => this.expandAll());
        this.elements.collapseAllBtn.addEventListener('click', () => this.collapseAll());

        this.elements.formatSelect.addEventListener('change', (e) => {
            this.currentFormat = e.target.value;
        });

        this.elements.exportFormat.addEventListener('change', (e) => {
            this.exportFormat = e.target.value;
            this.updateOutput();
        });

        this.elements.modalSaveBtn.addEventListener('click', () => this.saveEdit());
        this.elements.modalCancelBtn.addEventListener('click', () => this.closeModal());

        this.elements.modal.addEventListener('click', (e) => {
            if (e.target === this.elements.modal) {
                this.closeModal();
            }
        });

        this.elements.editType.addEventListener('change', (e) => {
            const type = e.target.value;
            if (type === 'object') {
                this.elements.editValue.value = '{}';
            } else if (type === 'array') {
                this.elements.editValue.value = '[]';
            } else if (type === 'null') {
                this.elements.editValue.value = 'null';
            } else if (type === 'boolean') {
                this.elements.editValue.value = 'false';
            }
        });
    }

    parseInput() {
        const input = this.elements.inputArea.value.trim();

        if (!input) {
            this.showStatus('Please enter some data to parse', 'error');
            return;
        }

        try {
            const parser = Parsers[this.currentFormat];
            if (!parser) {
                throw new Error(`Parser for ${this.currentFormat} not found`);
            }

            this.data = parser.parse(input);
            this.renderTree();
            this.updateOutput();
            this.showStatus(`Successfully parsed ${this.currentFormat.toUpperCase()}`, 'success');
        } catch (error) {
            this.showStatus(`Error: ${error.message}`, 'error');
            console.error(error);
        }
    }

    renderTree() {
        if (!this.data) {
            this.elements.treeView.innerHTML = '<p style="color: #94a3b8;">No data loaded. Parse some data to get started.</p>';
            return;
        }

        this.elements.treeView.innerHTML = '';
        this.renderNode(this.data, 'root', this.elements.treeView, [], true);
    }

    renderNode(value, key, parentElement, path, isRoot = false) {
        const nodeDiv = document.createElement('div');
        nodeDiv.className = isRoot ? 'tree-node tree-node-root' : 'tree-node';

        const headerDiv = document.createElement('div');
        headerDiv.className = 'tree-node-header';

        const type = this.getType(value);
        const hasChildren = (type === 'object' || type === 'array') && this.hasContent(value);

        // Toggle button
        const toggleSpan = document.createElement('span');
        toggleSpan.className = 'tree-toggle';
        toggleSpan.textContent = hasChildren ? '▼' : '  ';
        if (hasChildren) {
            toggleSpan.style.cursor = 'pointer';
            toggleSpan.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleNode(nodeDiv);
            });
        }
        headerDiv.appendChild(toggleSpan);

        // Key
        const keySpan = document.createElement('span');
        keySpan.className = 'tree-key';
        keySpan.textContent = key;
        headerDiv.appendChild(keySpan);

        // Type indicator
        const typeSpan = document.createElement('span');
        typeSpan.className = 'tree-type';
        typeSpan.textContent = `[${type}]`;
        headerDiv.appendChild(typeSpan);

        // Value (for primitives)
        if (!hasChildren) {
            const valueSpan = document.createElement('span');
            valueSpan.className = `tree-value ${type}`;
            valueSpan.textContent = `: ${this.formatValue(value)}`;
            headerDiv.appendChild(valueSpan);
        }

        // Action buttons
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'tree-actions-btn';

        const editBtn = document.createElement('button');
        editBtn.className = 'action-btn edit';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.openEditModal(path, key, value, 'edit');
        });
        actionsDiv.appendChild(editBtn);

        if (type === 'object' || type === 'array') {
            const addBtn = document.createElement('button');
            addBtn.className = 'action-btn add';
            addBtn.textContent = 'Add';
            addBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.openEditModal([...path, key], null, null, 'add');
            });
            actionsDiv.appendChild(addBtn);
        }

        if (!isRoot) {
            const deleteBtn = document.createElement('button');
            deleteBtn.className = 'action-btn delete';
            deleteBtn.textContent = 'Delete';
            deleteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteNode(path, key);
            });
            actionsDiv.appendChild(deleteBtn);
        }

        headerDiv.appendChild(actionsDiv);
        nodeDiv.appendChild(headerDiv);

        // Children
        if (hasChildren) {
            const childrenDiv = document.createElement('div');
            childrenDiv.className = 'tree-children';

            if (type === 'array') {
                value.forEach((item, index) => {
                    this.renderNode(item, `[${index}]`, childrenDiv, [...path, key]);
                });
            } else if (type === 'object') {
                Object.entries(value).forEach(([childKey, childValue]) => {
                    this.renderNode(childValue, childKey, childrenDiv, [...path, key]);
                });
            }

            nodeDiv.appendChild(childrenDiv);
        }

        parentElement.appendChild(nodeDiv);
    }

    toggleNode(nodeDiv) {
        const childrenDiv = nodeDiv.querySelector('.tree-children');
        const toggleSpan = nodeDiv.querySelector('.tree-toggle');

        if (childrenDiv) {
            childrenDiv.classList.toggle('collapsed');
            toggleSpan.textContent = childrenDiv.classList.contains('collapsed') ? '▶' : '▼';
        }
    }

    expandAll() {
        document.querySelectorAll('.tree-children').forEach(el => {
            el.classList.remove('collapsed');
        });
        document.querySelectorAll('.tree-toggle').forEach(el => {
            if (el.textContent.trim() === '▶') {
                el.textContent = '▼';
            }
        });
        this.showStatus('Expanded all nodes', 'success');
    }

    collapseAll() {
        document.querySelectorAll('.tree-children').forEach(el => {
            el.classList.add('collapsed');
        });
        document.querySelectorAll('.tree-toggle').forEach(el => {
            if (el.textContent.trim() === '▼') {
                el.textContent = '▶';
            }
        });
        this.showStatus('Collapsed all nodes', 'success');
    }

    openEditModal(path, key, value, action) {
        this.editingPath = path;
        this.editingAction = action;

        if (action === 'add') {
            this.elements.modalTitle.textContent = 'Add New Item';
            this.elements.editKey.value = '';
            this.elements.editValue.value = '';
            this.elements.editType.value = 'string';
            this.elements.editKey.disabled = false;
        } else {
            this.elements.modalTitle.textContent = 'Edit Item';
            this.elements.editKey.value = key;
            this.elements.editKey.disabled = true;

            const type = this.getType(value);
            this.elements.editType.value = type;

            if (type === 'object' || type === 'array') {
                this.elements.editValue.value = JSON.stringify(value, null, 2);
            } else {
                this.elements.editValue.value = value === null ? 'null' : String(value);
            }
        }

        this.elements.modal.classList.add('active');
    }

    closeModal() {
        this.elements.modal.classList.remove('active');
        this.editingPath = null;
        this.editingAction = null;
    }

    saveEdit() {
        const key = this.elements.editKey.value.trim();
        const valueStr = this.elements.editValue.value.trim();
        const type = this.elements.editType.value;

        if (!key && this.editingAction === 'add') {
            this.showStatus('Key cannot be empty', 'error');
            return;
        }

        let value;
        try {
            if (type === 'string') {
                value = valueStr;
            } else if (type === 'number') {
                value = parseFloat(valueStr);
                if (isNaN(value)) throw new Error('Invalid number');
            } else if (type === 'boolean') {
                value = valueStr.toLowerCase() === 'true';
            } else if (type === 'null') {
                value = null;
            } else if (type === 'object' || type === 'array') {
                value = JSON.parse(valueStr);
            }
        } catch (error) {
            this.showStatus(`Invalid value: ${error.message}`, 'error');
            return;
        }

        if (this.editingAction === 'add') {
            this.addNode(this.editingPath, key, value);
        } else {
            this.updateNode(this.editingPath, key, value);
        }

        this.closeModal();
    }

    addNode(path, key, value) {
        const parent = this.getValueAtPath(this.data, path);

        if (Array.isArray(parent)) {
            parent.push(value);
        } else if (typeof parent === 'object') {
            parent[key] = value;
        }

        this.renderTree();
        this.updateOutput();
        this.showStatus('Item added successfully', 'success');
    }

    updateNode(path, key, value) {
        const parent = this.getValueAtPath(this.data, path);

        if (Array.isArray(parent)) {
            const index = parseInt(key.match(/\d+/)[0]);
            parent[index] = value;
        } else if (typeof parent === 'object') {
            parent[key] = value;
        }

        this.renderTree();
        this.updateOutput();
        this.showStatus('Item updated successfully', 'success');
    }

    deleteNode(path, key) {
        if (!confirm(`Are you sure you want to delete "${key}"?`)) {
            return;
        }

        const parent = this.getValueAtPath(this.data, path);

        if (Array.isArray(parent)) {
            const index = parseInt(key.match(/\d+/)[0]);
            parent.splice(index, 1);
        } else if (typeof parent === 'object') {
            delete parent[key];
        }

        this.renderTree();
        this.updateOutput();
        this.showStatus('Item deleted successfully', 'success');
    }

    getValueAtPath(obj, path) {
        if (!path || path.length === 0) return obj;

        let current = obj;
        for (const key of path) {
            if (key === 'root') continue;
            current = current[key];
        }
        return current;
    }

    updateOutput() {
        if (!this.data) {
            this.elements.outputArea.textContent = '';
            return;
        }

        try {
            const parser = Parsers[this.exportFormat];
            if (!parser) {
                throw new Error(`Serializer for ${this.exportFormat} not found`);
            }

            const output = parser.stringify(this.data, true);
            this.elements.outputArea.textContent = output;
        } catch (error) {
            this.showStatus(`Export error: ${error.message}`, 'error');
            console.error(error);
        }
    }

    exportData() {
        if (!this.data) {
            this.showStatus('No data to export', 'error');
            return;
        }

        try {
            const parser = Parsers[this.exportFormat];
            const output = parser.stringify(this.data, true);

            const blob = new Blob([output], { type: 'text/plain' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `export.${this.exportFormat}`;
            a.click();
            URL.revokeObjectURL(url);

            this.showStatus(`Exported as ${this.exportFormat.toUpperCase()}`, 'success');
        } catch (error) {
            this.showStatus(`Export error: ${error.message}`, 'error');
        }
    }

    copyOutput() {
        const text = this.elements.outputArea.textContent;
        if (!text) {
            this.showStatus('Nothing to copy', 'error');
            return;
        }

        navigator.clipboard.writeText(text).then(() => {
            this.showStatus('Copied to clipboard', 'success');
        }).catch(() => {
            this.showStatus('Failed to copy', 'error');
        });
    }

    clearAll() {
        this.elements.inputArea.value = '';
        this.elements.outputArea.textContent = '';
        this.data = null;
        this.renderTree();
        this.showStatus('Cleared all data', 'success');
    }

    loadSample() {
        const samples = {
            json: `{
  "name": "Datarama",
  "version": "1.0.0",
  "features": ["JSON", "XML", "YAML", "TOML"],
  "settings": {
    "theme": "dark",
    "autosave": true,
    "maxSize": 1000
  },
  "users": [
    {"id": 1, "name": "Alice", "active": true},
    {"id": 2, "name": "Bob", "active": false}
  ]
}`,
            xml: `<?xml version="1.0" encoding="UTF-8"?>
<root>
  <name>Datarama</name>
  <version>1.0.0</version>
  <features>
    <item>JSON</item>
    <item>XML</item>
    <item>YAML</item>
    <item>TOML</item>
  </features>
  <settings>
    <theme>dark</theme>
    <autosave>true</autosave>
    <maxSize>1000</maxSize>
  </settings>
</root>`,
            yaml: `name: Datarama
version: 1.0.0
features:
  - JSON
  - XML
  - YAML
  - TOML
settings:
  theme: dark
  autosave: true
  maxSize: 1000
users:
  - id: 1
    name: Alice
    active: true
  - id: 2
    name: Bob
    active: false`,
            toml: `name = "Datarama"
version = "1.0.0"
features = ["JSON", "XML", "YAML", "TOML"]

[settings]
theme = "dark"
autosave = true
maxSize = 1000

[[users]]
id = 1
name = "Alice"
active = true

[[users]]
id = 2
name = "Bob"
active = false`
        };

        this.elements.inputArea.value = samples[this.currentFormat];
        this.showStatus(`Loaded ${this.currentFormat.toUpperCase()} sample`, 'success');
    }

    showStatus(message, type = 'info') {
        this.elements.statusBar.textContent = message;
        this.elements.statusBar.className = 'status-bar';
        if (type) {
            this.elements.statusBar.classList.add(type);
        }
    }

    getType(value) {
        if (value === null) return 'null';
        if (Array.isArray(value)) return 'array';
        return typeof value;
    }

    hasContent(value) {
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object' && value !== null) return Object.keys(value).length > 0;
        return false;
    }

    formatValue(value) {
        if (value === null) return 'null';
        if (typeof value === 'string') return `"${value}"`;
        return String(value);
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    new DataEditor();
});
