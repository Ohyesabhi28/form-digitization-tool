# Form Digitization Tool 📄

A powerful web-based application that converts physical form images into digital, editable formats using advanced OCR (Optical Character Recognition) technology.

![Form Digitization Tool](https://img.shields.io/badge/Version-1.0.0-blue.svg)
![License](https://img.shields.io/badge/License-MIT-green.svg)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow.svg)

##  Features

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




##  Project Structure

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








## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.


---
