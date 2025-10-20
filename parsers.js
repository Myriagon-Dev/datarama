// ============================================================================
// DATA PARSERS AND SERIALIZERS
// ============================================================================

// JSON Parser & Serializer
const JSONParser = {
    parse(text) {
        try {
            return JSON.parse(text);
        } catch (error) {
            throw new Error(`JSON Parse Error: ${error.message}`);
        }
    },

    stringify(data, pretty = true) {
        try {
            return pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
        } catch (error) {
            throw new Error(`JSON Stringify Error: ${error.message}`);
        }
    }
};

// XML Parser & Serializer
const XMLParser = {
    parse(text) {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(text.trim(), "text/xml");

        const parserError = xmlDoc.querySelector("parsererror");
        if (parserError) {
            throw new Error(`XML Parse Error: ${parserError.textContent}`);
        }

        return this.xmlToObject(xmlDoc.documentElement);
    },

    xmlToObject(node) {
        if (node.nodeType === Node.TEXT_NODE) {
            return node.nodeValue.trim();
        }

        const obj = {};

        // Handle attributes
        if (node.attributes && node.attributes.length > 0) {
            obj['@attributes'] = {};
            for (let i = 0; i < node.attributes.length; i++) {
                const attr = node.attributes[i];
                obj['@attributes'][attr.name] = attr.value;
            }
        }

        // Handle child nodes
        const children = node.childNodes;
        let hasElementChildren = false;
        let textContent = '';

        for (let i = 0; i < children.length; i++) {
            const child = children[i];

            if (child.nodeType === Node.ELEMENT_NODE) {
                hasElementChildren = true;
                const childName = child.nodeName;
                const childValue = this.xmlToObject(child);

                if (obj[childName]) {
                    if (!Array.isArray(obj[childName])) {
                        obj[childName] = [obj[childName]];
                    }
                    obj[childName].push(childValue);
                } else {
                    obj[childName] = childValue;
                }
            } else if (child.nodeType === Node.TEXT_NODE) {
                textContent += child.nodeValue;
            }
        }

        // If only text content, return the text
        if (!hasElementChildren && textContent.trim()) {
            if (Object.keys(obj).length === 0) {
                return this.inferType(textContent.trim());
            }
            obj['#text'] = this.inferType(textContent.trim());
        }

        return Object.keys(obj).length > 0 ? obj : null;
    },

    inferType(value) {
        const trimmed = value.trim();
        if (trimmed === 'true') return true;
        if (trimmed === 'false') return false;
        if (trimmed === 'null') return null;
        if (!isNaN(trimmed) && trimmed !== '') return Number(trimmed);
        return value;
    },

    stringify(data, pretty = true) {
        let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xml += this.objectToXml(data, 'root', 0, pretty);
        return xml;
    },

    objectToXml(obj, nodeName, depth = 0, pretty = true) {
        const indent = pretty ? '  '.repeat(depth) : '';
        const newline = pretty ? '\n' : '';

        if (obj === null) {
            return `${indent}<${nodeName}>null</${nodeName}>${newline}`;
        }

        if (typeof obj !== 'object') {
            return `${indent}<${nodeName}>${this.escapeXml(String(obj))}</${nodeName}>${newline}`;
        }

        if (Array.isArray(obj)) {
            let xml = '';
            obj.forEach(item => {
                xml += this.objectToXml(item, nodeName, depth, pretty);
            });
            return xml;
        }

        let attributes = '';
        let children = '';
        let hasChildren = false;

        for (const [key, value] of Object.entries(obj)) {
            if (key === '@attributes' && typeof value === 'object') {
                for (const [attrName, attrValue] of Object.entries(value)) {
                    attributes += ` ${attrName}="${this.escapeXml(String(attrValue))}"`;
                }
            } else if (key === '#text') {
                children += this.escapeXml(String(value));
            } else {
                hasChildren = true;
                children += this.objectToXml(value, key, depth + 1, pretty);
            }
        }

        if (hasChildren || children.includes('<')) {
            return `${indent}<${nodeName}${attributes}>${newline}${children}${indent}</${nodeName}>${newline}`;
        } else if (children) {
            return `${indent}<${nodeName}${attributes}>${children}</${nodeName}>${newline}`;
        } else {
            return `${indent}<${nodeName}${attributes}/>${newline}`;
        }
    },

    escapeXml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }
};

// YAML Parser & Serializer
const YAMLParser = {
    parse(text) {
        try {
            const lines = text.split('\n');
            const root = { value: null, children: [] };
            const stack = [{ indent: -1, node: root }];

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i];

                // Skip empty lines and comments
                if (!line.trim() || line.trim().startsWith('#')) continue;

                const indent = line.search(/\S/);
                const content = line.trim();

                // Pop stack until we find the parent
                while (stack.length > 1 && stack[stack.length - 1].indent >= indent) {
                    stack.pop();
                }

                const parent = stack[stack.length - 1].node;

                // Parse the line
                if (content.startsWith('- ')) {
                    // Array item
                    const value = content.substring(2).trim();
                    if (value.includes(':')) {
                        // Object in array
                        const obj = this.parseKeyValue(value);
                        const node = { type: 'object', value: obj.key, data: {}, children: [] };
                        if (obj.value !== null) {
                            node.data[obj.key] = obj.value;
                        }

                        if (!Array.isArray(parent.children)) {
                            parent.children = [];
                        }
                        parent.children.push(node);
                        stack.push({ indent, node });
                    } else {
                        // Simple array item
                        if (!Array.isArray(parent.children)) {
                            parent.children = [];
                        }
                        parent.children.push({ type: 'value', value: this.parseValue(value) });
                    }
                } else if (content.includes(':')) {
                    // Key-value pair
                    const obj = this.parseKeyValue(content);
                    const node = { type: 'object', value: obj.key, data: {}, children: [] };

                    if (obj.value !== null) {
                        node.data[obj.key] = obj.value;
                    }

                    if (parent.children) {
                        parent.children.push(node);
                    } else {
                        parent.children = [node];
                    }

                    stack.push({ indent, node });
                }
            }

            return this.buildObject(root);
        } catch (error) {
            throw new Error(`YAML Parse Error: ${error.message}`);
        }
    },

    parseKeyValue(line) {
        const colonIndex = line.indexOf(':');
        const key = line.substring(0, colonIndex).trim();
        const valueStr = line.substring(colonIndex + 1).trim();
        const value = valueStr ? this.parseValue(valueStr) : null;
        return { key, value };
    },

    parseValue(str) {
        if (!str) return null;
        if (str === 'null' || str === '~') return null;
        if (str === 'true') return true;
        if (str === 'false') return false;
        if (/^-?\d+$/.test(str)) return parseInt(str, 10);
        if (/^-?\d*\.\d+$/.test(str)) return parseFloat(str);

        // Remove quotes
        if ((str.startsWith('"') && str.endsWith('"')) ||
            (str.startsWith("'") && str.endsWith("'"))) {
            return str.substring(1, str.length - 1);
        }

        return str;
    },

    buildObject(node) {
        if (!node.children || node.children.length === 0) {
            return node.data && Object.keys(node.data).length > 0 ? node.data : {};
        }

        // Check if it's an array
        const isArray = node.children.every(child =>
            child.type === 'value' || !child.value
        );

        if (isArray) {
            return node.children.map(child => {
                if (child.type === 'value') return child.value;
                return this.buildObject(child);
            });
        }

        // It's an object
        const obj = {};
        node.children.forEach(child => {
            const key = child.value;
            if (child.data && child.data[key] !== undefined) {
                obj[key] = child.data[key];
            } else {
                obj[key] = this.buildObject(child);
            }
        });

        return obj;
    },

    stringify(data, pretty = true) {
        return this.stringifyValue(data, 0);
    },

    stringifyValue(value, indent = 0) {
        const prefix = '  '.repeat(indent);

        if (value === null || value === undefined) {
            return 'null';
        }

        if (typeof value === 'boolean') {
            return String(value);
        }

        if (typeof value === 'number') {
            return String(value);
        }

        if (typeof value === 'string') {
            // Quote strings with special characters
            if (value.includes(':') || value.includes('#') || value.includes('\n') ||
                value.match(/^\d/) || ['true', 'false', 'null'].includes(value.toLowerCase())) {
                return `"${value.replace(/"/g, '\\"')}"`;
            }
            return value;
        }

        if (Array.isArray(value)) {
            if (value.length === 0) return '[]';
            let result = '';
            value.forEach(item => {
                if (typeof item === 'object' && item !== null && !Array.isArray(item)) {
                    result += `\n${prefix}- `;
                    const itemStr = this.stringifyValue(item, indent + 1);
                    const lines = itemStr.split('\n');
                    result += lines[0];
                    for (let i = 1; i < lines.length; i++) {
                        result += `\n${prefix}  ${lines[i]}`;
                    }
                } else {
                    result += `\n${prefix}- ${this.stringifyValue(item, indent + 1)}`;
                }
            });
            return result;
        }

        if (typeof value === 'object') {
            const keys = Object.keys(value);
            if (keys.length === 0) return '{}';

            let result = '';
            keys.forEach((key, index) => {
                const val = value[key];
                const valStr = this.stringifyValue(val, indent + 1);

                if (typeof val === 'object' && val !== null) {
                    result += `${index > 0 ? '\n' + prefix : ''}${key}:${valStr}`;
                } else {
                    result += `${index > 0 ? '\n' + prefix : ''}${key}: ${valStr}`;
                }
            });
            return result;
        }

        return String(value);
    }
};

// TOML Parser & Serializer
const TOMLParser = {
    parse(text) {
        try {
            const lines = text.split('\n');
            const root = {};
            let currentSection = root;
            let currentPath = [];

            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].trim();

                // Skip empty lines and comments
                if (!line || line.startsWith('#')) continue;

                // Handle section headers [section]
                if (line.startsWith('[') && line.endsWith(']')) {
                    const sectionName = line.substring(1, line.length - 1).trim();

                    // Handle array of tables [[section]]
                    const isArrayTable = line.startsWith('[[') && line.endsWith(']]');
                    const actualSection = isArrayTable ?
                        sectionName.substring(1, sectionName.length - 1) : sectionName;

                    const path = actualSection.split('.');
                    currentPath = path;
                    currentSection = root;

                    // Navigate/create the path
                    for (let j = 0; j < path.length; j++) {
                        const key = path[j];
                        if (isArrayTable && j === path.length - 1) {
                            if (!currentSection[key]) {
                                currentSection[key] = [];
                            }
                            const newObj = {};
                            currentSection[key].push(newObj);
                            currentSection = newObj;
                        } else {
                            if (!currentSection[key]) {
                                currentSection[key] = {};
                            }
                            currentSection = currentSection[key];
                        }
                    }
                    continue;
                }

                // Handle key-value pairs
                if (line.includes('=')) {
                    const equalIndex = line.indexOf('=');
                    const key = line.substring(0, equalIndex).trim();
                    const valueStr = line.substring(equalIndex + 1).trim();

                    currentSection[key] = this.parseValue(valueStr);
                }
            }

            return root;
        } catch (error) {
            throw new Error(`TOML Parse Error: ${error.message}`);
        }
    },

    parseValue(str) {
        str = str.trim();

        // Boolean
        if (str === 'true') return true;
        if (str === 'false') return false;

        // String
        if (str.startsWith('"') && str.endsWith('"')) {
            return str.substring(1, str.length - 1)
                .replace(/\\n/g, '\n')
                .replace(/\\t/g, '\t')
                .replace(/\\"/g, '"')
                .replace(/\\\\/g, '\\');
        }
        if (str.startsWith("'") && str.endsWith("'")) {
            return str.substring(1, str.length - 1);
        }

        // Array
        if (str.startsWith('[') && str.endsWith(']')) {
            const content = str.substring(1, str.length - 1).trim();
            if (!content) return [];

            const items = [];
            let current = '';
            let inString = false;
            let stringChar = '';
            let depth = 0;

            for (let i = 0; i < content.length; i++) {
                const char = content[i];

                if ((char === '"' || char === "'") && content[i - 1] !== '\\') {
                    if (!inString) {
                        inString = true;
                        stringChar = char;
                    } else if (char === stringChar) {
                        inString = false;
                    }
                }

                if (!inString) {
                    if (char === '[' || char === '{') depth++;
                    if (char === ']' || char === '}') depth--;

                    if (char === ',' && depth === 0) {
                        items.push(this.parseValue(current.trim()));
                        current = '';
                        continue;
                    }
                }

                current += char;
            }

            if (current.trim()) {
                items.push(this.parseValue(current.trim()));
            }

            return items;
        }

        // Inline table
        if (str.startsWith('{') && str.endsWith('}')) {
            const content = str.substring(1, str.length - 1).trim();
            if (!content) return {};

            const obj = {};
            const pairs = this.splitInlineTable(content);

            pairs.forEach(pair => {
                const [key, value] = pair.split('=').map(s => s.trim());
                obj[key] = this.parseValue(value);
            });

            return obj;
        }

        // Number
        if (/^-?\d+$/.test(str)) return parseInt(str, 10);
        if (/^-?\d*\.\d+$/.test(str)) return parseFloat(str);

        // Date (simplified)
        if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
            return str; // Return as string for simplicity
        }

        return str;
    },

    splitInlineTable(str) {
        const items = [];
        let current = '';
        let inString = false;
        let stringChar = '';
        let depth = 0;

        for (let i = 0; i < str.length; i++) {
            const char = str[i];

            if ((char === '"' || char === "'") && str[i - 1] !== '\\') {
                if (!inString) {
                    inString = true;
                    stringChar = char;
                } else if (char === stringChar) {
                    inString = false;
                }
            }

            if (!inString) {
                if (char === '[' || char === '{') depth++;
                if (char === ']' || char === '}') depth--;

                if (char === ',' && depth === 0) {
                    items.push(current.trim());
                    current = '';
                    continue;
                }
            }

            current += char;
        }

        if (current.trim()) {
            items.push(current.trim());
        }

        return items;
    },

    stringify(data, pretty = true) {
        let result = '';
        const simple = {};
        const tables = {};

        // Separate simple values from tables
        for (const [key, value] of Object.entries(data)) {
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                tables[key] = value;
            } else {
                simple[key] = value;
            }
        }

        // Write simple key-values first
        for (const [key, value] of Object.entries(simple)) {
            result += `${key} = ${this.stringifyValue(value)}\n`;
        }

        if (Object.keys(simple).length > 0 && Object.keys(tables).length > 0) {
            result += '\n';
        }

        // Write tables
        for (const [key, value] of Object.entries(tables)) {
            result += this.stringifyTable(key, value);
        }

        return result.trim() + '\n';
    },

    stringifyTable(name, data, path = []) {
        let result = '';
        const fullPath = [...path, name];
        const simple = {};
        const nested = {};

        // Check if it's an array of tables
        if (Array.isArray(data)) {
            data.forEach(item => {
                result += `\n[[${fullPath.join('.')}]]\n`;
                for (const [key, value] of Object.entries(item)) {
                    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                        result += this.stringifyTable(key, value, fullPath);
                    } else {
                        result += `${key} = ${this.stringifyValue(value)}\n`;
                    }
                }
            });
            return result;
        }

        // Separate simple values from nested tables
        for (const [key, value] of Object.entries(data)) {
            if (typeof value === 'object' && value !== null && !Array.isArray(value) &&
                !this.isSimpleObject(value)) {
                nested[key] = value;
            } else {
                simple[key] = value;
            }
        }

        // Write section header
        result += `\n[${fullPath.join('.')}]\n`;

        // Write simple values
        for (const [key, value] of Object.entries(simple)) {
            result += `${key} = ${this.stringifyValue(value)}\n`;
        }

        // Write nested tables
        for (const [key, value] of Object.entries(nested)) {
            result += this.stringifyTable(key, value, fullPath);
        }

        return result;
    },

    isSimpleObject(obj) {
        return Object.values(obj).every(value =>
            typeof value !== 'object' || value === null || Array.isArray(value)
        );
    },

    stringifyValue(value) {
        if (value === null || value === undefined) {
            return '""';
        }

        if (typeof value === 'boolean') {
            return String(value);
        }

        if (typeof value === 'number') {
            return String(value);
        }

        if (typeof value === 'string') {
            return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\t/g, '\\t')}"`;
        }

        if (Array.isArray(value)) {
            return '[' + value.map(v => this.stringifyValue(v)).join(', ') + ']';
        }

        if (typeof value === 'object') {
            const pairs = Object.entries(value).map(([k, v]) => `${k} = ${this.stringifyValue(v)}`);
            return '{' + pairs.join(', ') + '}';
        }

        return String(value);
    }
};

// Export parsers
const Parsers = {
    json: JSONParser,
    xml: XMLParser,
    yaml: YAMLParser,
    toml: TOMLParser
};
