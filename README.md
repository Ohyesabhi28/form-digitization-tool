# Form Digitization Tool 📄✨

A powerful web-based application that converts physical form images into digital, editable formats using advanced OCR (Optical Character Recognition) technology.

![Form Digitization Tool](https://img.shields.io/badge/Version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow.svg)

## 🌟 Features

### Core Functionality
- **Intelligent OCR Processing**: Advanced text extraction using Tesseract.js
- **Auto-Form Generation**: Automatically creates digital forms from extracted text
- **Real-time Processing**: Live progress tracking during document analysis
- **Image Enhancement**: Built-in preprocessing to improve OCR accuracy
- **Multi-format Export**: Export to PDF, JSON, and save locally

### Advanced Capabilities
- **Coordinate Extraction**: Precise GPS coordinates from location data
- **Area Measurement**: Converts traditional land measurements (Bigha, Katha) to metric units
- **Smart Data Categorization**: Automatically organizes extracted data by type
- **Document Templates**: Specialized handling for different document types
- **Results Management**: Comprehensive results viewing and editing interface

### User Experience
- **Drag & Drop Interface**: Easy file upload with visual feedback
- **Responsive Design**: Works seamlessly across desktop and mobile devices
- **Real-time Validation**: Instant feedback and error handling
- **Progress Tracking**: Visual progress bars for all operations
- **Data Persistence**: Automatic saving and recovery of processed documents

## 🚀 Quick Start

### Prerequisites
- Modern web browser (Chrome, Firefox, Safari, Edge)
- Internet connection (for external dependencies and geocoding services)

### Installation
1. Clone or download this repository
2. Open `index.html` in your web browser
3. Start digitizing documents immediately!

```bash
# If using a local server (recommended)
python -m http.server 8000
# or
npx serve .
```

## 📖 Usage

### Basic Workflow
1. **Upload Document**: Drag and drop or browse to select your form image
2. **Automatic Processing**: The tool automatically extracts text and creates form fields
3. **Review & Edit**: Verify extracted data and make corrections if needed
4. **Export Results**: Save as PDF, JSON, or print the digitized form

### Supported Image Formats
- JPEG (.jpg, .jpeg)
- PNG (.png)
- GIF (.gif)
- BMP (.bmp)
- WebP (.webp)

### Best Practices for Image Quality
- Use high-resolution images (minimum 300 DPI)
- Ensure good lighting and minimal shadows
- Keep the document flat and properly aligned
- Clean the document surface before scanning

## 🏗️ Project Structure

```
digitise/
├── index.html                  # Main application interface
├── script.js                   # Core application logic
├── styles.css                  # Main stylesheet
├── coordinate-extractor.html   # Coordinate extraction interface
├── coordinate-extractor.js     # Coordinate processing logic
├── coordinate-styles.css       # Coordinate tool styles
├── area-coordinate-extractor.js # Advanced area calculation
├── results.html               # Results display page
├── results.js                 # Results management logic
├── results.css                # Results page styles
└── README.md                  # This file
```

## 🔧 Technical Details

### Core Technologies
- **Frontend**: Pure HTML5, CSS3, ES6+ JavaScript
- **OCR Engine**: [Tesseract.js](https://github.com/naptha/tesseract.js) v4
- **PDF Generation**: [jsPDF](https://github.com/parallax/jsPDF)
- **Maps**: [Leaflet](https://leafletjs.com/) for coordinate visualization
- **Geocoding**: OpenStreetMap Nominatim API

### Key Components

#### FormDigitizer Class (`script.js`)
- Main application controller
- Handles file processing and OCR operations
- Manages form generation and data extraction
- Coordinates geocoding and area calculations

#### PreciseCoordinateExtractor (`coordinate-extractor.js`)
- Specialized coordinate extraction from land documents
- Multi-source geocoding for improved accuracy
- Advanced area measurement processing

#### ResultsManager (`results.js`)
- Comprehensive results display and management
- Data categorization and editing capabilities
- Export functionality for multiple formats

### OCR Configuration
The application uses optimized Tesseract.js parameters:
```javascript
tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,()/:&-\n '
tessedit_pageseg_mode: '6'  // Single uniform block of text
preserve_interword_spaces: '1'
```

## 📊 Data Processing

### Supported Document Types
- **Land Records**: Forest land documents, property deeds
- **Government Forms**: Various administrative forms
- **Personal Documents**: Applications, registrations
- **Survey Documents**: Land survey reports

### Area Conversion Support
The tool automatically converts traditional Indian land measurements:
- **Bigha** to Square Meters, Acres, Hectares
- **Katha** and **Dhur** subdivisions
- Real-time metric conversions with high precision

### Coordinate Processing
- Multi-service geocoding (Nominatim, Photon)
- Address parsing and validation
- Coordinate accuracy scoring
- Interactive map visualization

## 🎨 Customization

### Styling
The application uses CSS custom properties for easy theming:
```css
:root {
  --primary-color: #007bff;
  --success-color: #48bb78;
  --warning-color: #ed8936;
  --danger-color: #f56565;
}
```

### Adding New Templates
To add support for new document types:
1. Create a new template function in `script.js`
2. Add template detection logic
3. Define field mappings and extraction patterns

## 🔒 Privacy & Security

### Data Handling
- **Local Processing**: All OCR processing happens in the browser
- **No Server Dependencies**: No sensitive data sent to external servers (except geocoding)
- **Client-side Storage**: Uses localStorage for data persistence
- **Temporary Processing**: Uploaded images are not permanently stored

### External API Usage
- **Geocoding Services**: Only location data is sent for coordinate lookup
- **CDN Dependencies**: External libraries loaded from trusted CDNs

## 🐛 Troubleshooting

### Common Issues

**OCR Not Working**
- Check internet connection for Tesseract.js loading
- Try image enhancement feature before extraction
- Ensure image quality is sufficient

**Poor Text Recognition**
- Use the "Enhance Image" feature
- Try higher resolution images
- Ensure document is flat and well-lit

**Geocoding Failures**
- Check internet connection
- Verify location information is present in document
- Try manual coordinate lookup if automatic fails

**Performance Issues**
- Close other browser tabs to free memory
- Try smaller image files
- Use Chrome or Firefox for best performance

## 🤝 Contributing

Contributions are welcome! Areas for improvement:
- Support for additional document types
- Enhanced OCR accuracy algorithms
- Additional export formats
- Mobile app version
- Multi-language OCR support

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Tesseract.js](https://github.com/naptha/tesseract.js) for OCR capabilities
- [jsPDF](https://github.com/parallax/jsPDF) for PDF generation
- [Leaflet](https://leafletjs.com/) for mapping functionality
- [OpenStreetMap](https://www.openstreetmap.org/) for geocoding services
- [Font Awesome](https://fontawesome.com/) for icons

## 📞 Support

For support, bug reports, or feature requests:
- Open an issue on GitHub
- Check the troubleshooting section above
- Review the project documentation

---

**Made with ❤️ for digital document processing**