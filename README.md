# Datarama - Universal Data Storage Editor

A powerful, browser-based graphical editor for multiple data storage formats including JSON, XML, YAML, and TOML.

## Features

- **Multi-Format Support**: Parse and edit JSON, XML, YAML, and TOML data
- **Tree View**: Visualize data structure in an interactive, collapsible tree
- **Full CRUD Operations**: Create, Read, Update, and Delete any node in the data structure
- **Format Conversion**: Load data in one format and export it in another
- **Real-Time Preview**: See your changes reflected immediately in the output
- **Type-Aware Editing**: Edit values with proper type handling (string, number, boolean, null, object, array)
- **Sample Data**: Quick load sample data for each format
- **Modern UI**: Clean, responsive interface with a beautiful gradient header

## Getting Started

### Quick Start

1. Open `index.html` in any modern web browser
2. Select your input format (JSON, XML, YAML, or TOML)
3. Paste your data or click "Load Sample" to try it out
4. Click "Parse & Load" to visualize your data
5. Edit, add, or delete nodes using the action buttons
6. Export your data in any supported format

### No Installation Required

This is a pure client-side application with no dependencies. Simply:
- Clone the repository
- Open `index.html` in your browser
- Start editing!

## Usage Guide

### Parsing Data

1. **Select Format**: Choose the format of your input data (JSON, XML, YAML, or TOML)
2. **Input Data**: Paste your data in the left panel or click "Load Sample"
3. **Parse**: Click "Parse & Load" to visualize the data structure

### Editing Data

The tree view provides three action buttons for each node:

- **Edit**: Modify the key (for new items) and value
  - Select the appropriate type (string, number, boolean, null, object, array)
  - For objects and arrays, use JSON notation

- **Add**: Add a new child item to objects or arrays
  - Specify the key and value
  - Choose the data type

- **Delete**: Remove the node from the structure
  - Confirmation required to prevent accidental deletion

### Tree Navigation

- **Expand/Collapse**: Click the arrow (▼/▶) next to any node to show/hide children
- **Expand All**: Show all nested structures at once
- **Collapse All**: Hide all nested structures

### Exporting Data

1. **Select Export Format**: Choose the output format (can be different from input)
2. **Preview**: View the formatted output in the right panel
3. **Export**: Download the data as a file
4. **Copy**: Copy the output to clipboard

## Supported Formats

### JSON (JavaScript Object Notation)
- Industry standard for data interchange
- Native JavaScript support
- Easy to read and write

### XML (eXtensible Markup Language)
- Widely used in enterprise applications
- Supports attributes and nested elements
- Document-oriented structure

### YAML (YAML Ain't Markup Language)
- Human-readable data serialization
- Popular for configuration files
- Minimal syntax with significant whitespace

### TOML (Tom's Obvious, Minimal Language)
- Configuration file format
- Clear and unambiguous semantics
- Easy to parse and generate

## Format Conversion Examples

Convert between any formats effortlessly:

**JSON → YAML**
```json
{"name": "example", "value": 42}
```
```yaml
name: example
value: 42
```

**YAML → XML**
```yaml
user:
  name: Alice
  age: 30
```
```xml
<root>
  <user>
    <name>Alice</name>
    <age>30</age>
  </user>
</root>
```

**XML → TOML**
```xml
<config>
  <database>
    <host>localhost</host>
    <port>5432</port>
  </database>
</config>
```
```toml
[config.database]
host = "localhost"
port = 5432
```

## Technical Details

### File Structure

```
datarama/
├── index.html      # Main HTML structure
├── styles.css      # Application styling
├── parsers.js      # Format parsers and serializers
├── app.js          # Core application logic
└── README.md       # Documentation
```

### Browser Compatibility

Works in all modern browsers:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

### Technologies Used

- **HTML5**: Structure and semantics
- **CSS3**: Modern styling with CSS Grid and Flexbox
- **Vanilla JavaScript**: No frameworks or dependencies
- **DOM API**: For XML parsing
- **File API**: For data export

## Features in Detail

### Tree View Rendering
- Color-coded by data type
- Visual hierarchy with indentation
- Collapsible sections for large datasets
- Inline action buttons

### Data Type Support
- **Primitives**: string, number, boolean, null
- **Collections**: object, array
- **Nested Structures**: Unlimited nesting depth

### Error Handling
- Parse errors with helpful messages
- Validation before saving edits
- Confirmation dialogs for destructive actions

### User Experience
- Responsive design for all screen sizes
- Status bar for operation feedback
- Modal dialogs for editing
- Keyboard-friendly interface

## Use Cases

- **Configuration Management**: Edit config files in various formats
- **Data Transformation**: Convert between formats
- **API Development**: Test and visualize API responses
- **Learning**: Understand data structure relationships
- **Debugging**: Inspect and modify complex data structures

## Limitations

### Parser Limitations

**YAML**:
- Basic implementation supporting common use cases
- May not support all YAML 1.2 features
- Complex multi-line strings might need special handling

**TOML**:
- Supports most common TOML features
- Date/time values treated as strings
- Inline arrays and tables fully supported

**XML**:
- Attributes stored under `@attributes` key
- Text content stored under `#text` key
- Mixed content (text + elements) may require special handling

### General Limitations
- Client-side only (no server-side processing)
- Limited to browser memory constraints
- No file system access beyond downloads

## Development

### Extending the Editor

The codebase is modular and easy to extend:

1. **Add New Format**: Implement parser/serializer in `parsers.js`
2. **Custom Styling**: Modify `styles.css`
3. **New Features**: Extend the `DataEditor` class in `app.js`

### Parser Interface

Each parser must implement:
```javascript
{
    parse(text) { /* return object */ },
    stringify(data, pretty) { /* return string */ }
}
```

## License

This project is open source and available for any use.

## Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests
- Improve documentation

## Roadmap

Potential future enhancements:
- Drag-and-drop file upload
- Search and filter in tree view
- Diff view for comparing data
- Validation schemas
- Import/export presets
- Keyboard shortcuts
- Dark/light theme toggle
- Undo/redo functionality

## Support

For issues, questions, or suggestions, please open an issue in the repository.

---

Built with care for developers who work with data. Happy editing!
