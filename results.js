// Results Page JavaScript

class ResultsManager {
    constructor() {
        this.extractedData = {};
        this.rawText = '';
        this.documentTitle = 'Document Details';
        
        this.init();
    }

    init() {
        this.loadDataFromStorage();
        this.displayResults();
        this.updateSummary();
    }

    loadDataFromStorage() {
        // Get data from URL parameters or localStorage
        const urlParams = new URLSearchParams(window.location.search);
        const dataParam = urlParams.get('data');
        
        if (dataParam) {
            try {
                const decodedData = JSON.parse(decodeURIComponent(dataParam));
                this.extractedData = decodedData.extractedData || {};
                this.rawText = decodedData.rawText || '';
                this.documentTitle = decodedData.documentTitle || 'Document Details';
            } catch (error) {
                console.error('Error parsing URL data:', error);
                this.loadFromLocalStorage();
            }
        } else {
            this.loadFromLocalStorage();
        }
    }

    loadFromLocalStorage() {
        // Fallback to localStorage
        const savedData = localStorage.getItem('currentExtractionResults');
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                this.extractedData = data.extractedData || {};
                this.rawText = data.rawText || '';
                this.documentTitle = data.documentTitle || 'Document Details';
            } catch (error) {
                console.error('Error loading from localStorage:', error);
                this.showEmptyState();
            }
        } else {
            this.showEmptyState();
        }
    }

    displayResults() {
        if (Object.keys(this.extractedData).length === 0) {
            this.showEmptyState();
            return;
        }

        // Update document title
        document.getElementById('documentTitle').textContent = this.documentTitle;

        // Categorize and display data
        this.categorizeAndDisplayData();
        
        // Show raw text if available
        if (this.rawText) {
            this.displayRawText();
        }
    }

    categorizeAndDisplayData() {
        const categories = {
            personal: [],
            address: [],
            property: [],
            official: [],
            coordinates: [],
            area_measurement: [],
            other: []
        };

        // Categorize the extracted data
        Object.keys(this.extractedData).forEach(key => {
            const value = this.extractedData[key];
            if (!value || !value.trim()) return;

            const category = this.categorizeField(key, value);
            categories[category].push({ key, value, label: this.getFieldLabel(key) });
        });

        // Display each category
        Object.keys(categories).forEach(category => {
            if (categories[category].length > 0) {
                this.displayCategory(category, categories[category]);
            }
        });
    }

    categorizeField(key, value) {
        const keyLower = key.toLowerCase();
        
        if (keyLower.includes('name') || keyLower.includes('father') || keyLower.includes('mother') || keyLower.includes('spouse')) {
            return 'personal';
        }
        if (keyLower.includes('village') || keyLower.includes('district') || keyLower.includes('address') || keyLower.includes('tehsil')) {
            return 'address';
        }
        if (keyLower.includes('area') || keyLower.includes('khasra') || keyLower.includes('land') || keyLower.includes('property')) {
            return 'property';
        }
        if (keyLower.includes('official') || keyLower.includes('officer') || keyLower.includes('designation')) {
            return 'official';
        }
        if (keyLower.includes('coordinates')) {
            return 'coordinates';
        }
        if (keyLower.includes('area_measurement')) {
            return 'area_measurement';
        }
        
        return 'other';
    }

    displayCategory(category, fields) {
        const sectionId = category + 'Section';
        const contentId = category + 'Content';
        
        const section = document.getElementById(sectionId);
        const content = document.getElementById(contentId);
        
        if (!section || !content) return;

        section.style.display = 'block';
        content.innerHTML = '';

        fields.forEach(field => {
            const fieldElement = this.createFieldElement(field);
            content.appendChild(fieldElement);
        });
    }

    editField(category, field) {
        const modal = document.getElementById('editModal');
        const input = document.getElementById('editInput');
        const saveBtn = document.getElementById('saveEdit');
        
        input.value = this.extractedData[field] || '';
        modal.style.display = 'block';
        input.focus();
        
        // Add spell check and validation
        input.setAttribute('spellcheck', 'true');
        
        saveBtn.onclick = () => {
            let newValue = input.value.trim();
            
            // Apply corrections based on field type
            if (field.includes('name')) {
                newValue = this.correctNameField(newValue);
            } else if (field.includes('address') || field.includes('village') || field.includes('district')) {
                newValue = this.correctPlaceField(newValue);
            }
            
            this.extractedData[field] = newValue;
            this.renderCategories();
            modal.style.display = 'none';
            this.showNotification('Field updated and corrected!', 'success');
        };
    }

    correctNameField(name) {
        if (!name || typeof name !== 'string') return name;
        
        let corrected = name.trim();
        
        // Remove common OCR artifacts from names
        corrected = corrected.replace(/[0-9]/g, ''); // Remove numbers from names
        corrected = corrected.replace(/[^a-zA-Z\s.]/g, ''); // Keep only letters, spaces, dots
        corrected = corrected.replace(/\s+/g, ' '); // Normalize spaces
        corrected = corrected.replace(/^\.|\.$/g, ''); // Remove leading/trailing dots
        
        // Capitalize properly
        corrected = corrected.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
        
        return corrected.trim();
    }

    correctPlaceField(place) {
        if (!place || typeof place !== 'string') return place;
        
        let corrected = place.trim();
        
        // Keep numbers for addresses but clean up
        corrected = corrected.replace(/[^a-zA-Z0-9\s.,\-]/g, ''); // Keep letters, numbers, basic punctuation
        corrected = corrected.replace(/\s+/g, ' '); // Normalize spaces
        
        // Capitalize properly
        corrected = corrected.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
        
        return corrected.trim();
    }
    
    openInMaps(latitude, longitude) {
        const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
        window.open(url, '_blank');
    }
    
    copyCoordinates(coordinates) {
        navigator.clipboard.writeText(coordinates).then(() => {
            this.showNotification('Coordinates copied to clipboard!', 'success');
        }).catch(() => {
            this.showNotification('Failed to copy coordinates', 'error');
        });
    }

    createFieldElement(field) {
        const fieldDiv = document.createElement('div');
        fieldDiv.className = 'data-field';

        const label = document.createElement('div');
        label.className = 'field-label';
        label.textContent = field.label;

        const value = document.createElement('div');
        
        // Special handling for coordinates
        if (field.key === 'coordinates' && typeof field.value === 'object') {
            value.className = 'field-value coordinates';
            value.innerHTML = `
                <div class="coordinate-info">
                    <strong>Latitude:</strong> ${field.value.latitude}<br>
                    <strong>Longitude:</strong> ${field.value.longitude}<br>
                    <strong>Search Query:</strong> ${field.value.searchQuery}<br>
                    <div class="coordinate-actions">
                        <button onclick="resultsManager.openInMaps(${field.value.latitude}, ${field.value.longitude})" class="btn-map">
                            <i class="fas fa-map-marker-alt"></i> View on Map
                        </button>
                        <button onclick="resultsManager.copyCoordinates('${field.value.latitude}, ${field.value.longitude}')" class="btn-copy">
                            <i class="fas fa-copy"></i> Copy Coordinates
                        </button>
                    </div>
                </div>
            `;
        } 
        // Special handling for area measurements
        else if (field.key === 'area_measurement' && typeof field.value === 'object') {
            value.className = 'field-value area-measurement';
            value.innerHTML = `
                <div class="area-info">
                    <div class="original-measurement">
                        <strong>Original:</strong> ${field.value.original}
                    </div>
                    <div class="bigha-breakdown">
                        <strong>Breakdown:</strong> ${field.value.bighas} Bighas, ${field.value.kathas} Kathas, ${field.value.dhurs} Dhurs
                    </div>
                    <div class="total-bighas">
                        <strong>Total:</strong> ${field.value.totalBighas} Bighas
                    </div>
                    <div class="metric-conversions">
                        <div class="conversion-grid">
                            <div class="conversion-item">
                                <span class="unit">Square Meters:</span>
                                <span class="value">${field.value.squareMeters} m²</span>
                            </div>
                            <div class="conversion-item">
                                <span class="unit">Acres:</span>
                                <span class="value">${field.value.acres} acres</span>
                            </div>
                            <div class="conversion-item">
                                <span class="unit">Hectares:</span>
                                <span class="value">${field.value.hectares} ha</span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else {
            value.className = field.value.length > 100 ? 'field-value multiline' : 'field-value';
            value.textContent = field.value;
        }

        fieldDiv.appendChild(label);
        fieldDiv.appendChild(value);

        return fieldDiv;
    }

    getFieldLabel(key) {
        const categories = {
            'Personal Information': ['name', 'father', 'mother', 'spouse', 'family'],
            'Address & Location': ['village', 'district', 'tehsil', 'address', 'post', 'pin'],
            'Property Details': ['area', 'khasra', 'land', 'property', 'survey'],
            'Official Information': ['officer', 'designation', 'classification', 'category'],
            'Location Coordinates': ['coordinates'],
            'Additional Information': []
        };

        const labels = {
            name_1: 'Primary Name',
            name_2: 'Secondary Name',
            name_3: 'Additional Name',
            name_4: 'Fourth Name',
            name_5: 'Fifth Name',
            name_6: 'Sixth Name',
            address: 'Address',
            village: 'Village',
            district: 'District',
            tehsil: 'Tehsil/Taluka',
            area: 'Area',
            khasra_number: 'Khasra Number',
            land_area: 'Land Area',
            official_1: 'Official Information',
            official_2: 'Additional Official Info',
            coordinates: 'Location Coordinates',
            area_measurement: 'Area Measurement'
        };

        return labels[key] || this.cleanFieldLabel(key);
    }

    cleanFieldLabel(key) {
        return key
            .replace(/_/g, ' ')
            .replace(/([A-Z])/g, ' $1')
            .replace(/^./, str => str.toUpperCase())
            .trim();
    }

    displayRawText() {
        const rawTextSection = document.getElementById('rawTextSection');
        const rawTextArea = document.getElementById('rawTextArea');
        
        rawTextSection.style.display = 'block';
        rawTextArea.value = this.rawText;
    }

    updateSummary() {
        const fieldCount = Object.keys(this.extractedData).length;
        const extractionDate = new Date().toLocaleDateString();
        
        document.getElementById('fieldCount').textContent = `${fieldCount} fields extracted`;
        document.getElementById('extractionDate').textContent = extractionDate;
    }

    showEmptyState() {
        const mainContent = document.querySelector('.main-content');
        mainContent.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-file-alt"></i>
                <h3>No Data Available</h3>
                <p>No extracted data found. Please go back and process a document first.</p>
                <button class="btn btn-primary" onclick="goBack()">
                    <i class="fas fa-arrow-left"></i> Back to Scanner
                </button>
            </div>
        `;
    }
}

// Global functions
function goBack() {
    window.location.href = 'index.html';
}

function exportData() {
    const resultsManager = window.resultsManager;
    const data = {
        documentTitle: resultsManager.documentTitle,
        extractedData: resultsManager.extractedData,
        rawText: resultsManager.rawText,
        exportDate: new Date().toISOString()
    };

    const dataStr = JSON.stringify(data, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `extracted_data_${Date.now()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showNotification('Data exported successfully!', 'success');
}

function printResults() {
    window.print();
}

function saveResults() {
    const resultsManager = window.resultsManager;
    const timestamp = new Date().toISOString();
    const savedForms = JSON.parse(localStorage.getItem('savedForms') || '[]');
    
    savedForms.push({
        id: Date.now().toString(),
        timestamp: timestamp,
        title: resultsManager.documentTitle,
        data: resultsManager.extractedData,
        rawText: resultsManager.rawText
    });
    
    localStorage.setItem('savedForms', JSON.stringify(savedForms));
    showNotification('Results saved successfully!', 'success');
}

function editResults() {
    const resultsManager = window.resultsManager;
    const modal = document.getElementById('editModal');
    const modalBody = document.getElementById('editModalBody');
    
    modalBody.innerHTML = '';
    
    Object.keys(resultsManager.extractedData).forEach(key => {
        const value = resultsManager.extractedData[key];
        const label = resultsManager.getFieldLabel(key);
        
        const fieldDiv = document.createElement('div');
        fieldDiv.className = 'edit-field';
        
        const labelElement = document.createElement('label');
        labelElement.textContent = label;
        
        let inputElement;
        if (value.length > 100) {
            inputElement = document.createElement('textarea');
            inputElement.rows = 3;
        } else {
            inputElement = document.createElement('input');
            inputElement.type = 'text';
        }
        
        inputElement.value = value;
        inputElement.dataset.key = key;
        
        fieldDiv.appendChild(labelElement);
        fieldDiv.appendChild(inputElement);
        modalBody.appendChild(fieldDiv);
    });
    
    modal.style.display = 'block';
}

function closeEditModal() {
    document.getElementById('editModal').style.display = 'none';
}

function saveEdits() {
    const resultsManager = window.resultsManager;
    const inputs = document.querySelectorAll('#editModalBody input, #editModalBody textarea');
    
    inputs.forEach(input => {
        const key = input.dataset.key;
        resultsManager.extractedData[key] = input.value;
    });
    
    // Update localStorage
    const currentData = {
        extractedData: resultsManager.extractedData,
        rawText: resultsManager.rawText,
        documentTitle: resultsManager.documentTitle
    };
    localStorage.setItem('currentExtractionResults', JSON.stringify(currentData));
    
    // Refresh display
    resultsManager.displayResults();
    closeEditModal();
    showNotification('Changes saved successfully!', 'success');
}

function processAnother() {
    // Clear current data and go back to main page
    localStorage.removeItem('currentExtractionResults');
    window.location.href = 'index.html';
}

function toggleRawText() {
    const content = document.getElementById('rawTextContent');
    const isVisible = content.style.display !== 'none';
    content.style.display = isVisible ? 'none' : 'block';
}

function copyRawText() {
    const textarea = document.getElementById('rawTextArea');
    textarea.select();
    document.execCommand('copy');
    showNotification('Raw text copied to clipboard!', 'success');
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 8px;
        color: white;
        font-weight: 600;
        z-index: 1001;
        transform: translateX(400px);
        transition: transform 0.3s ease;
    `;
    
    switch (type) {
        case 'success':
            notification.style.background = '#28a745';
            break;
        case 'error':
            notification.style.background = '#dc3545';
            break;
        default:
            notification.style.background = '#17a2b8';
    }
    
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    setTimeout(() => {
        notification.style.transform = 'translateX(400px)';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Initialize when page loads
window.addEventListener('DOMContentLoaded', () => {
    window.resultsManager = new ResultsManager();
});

// Handle modal clicks outside content
window.addEventListener('click', (event) => {
    const modal = document.getElementById('editModal');
    if (event.target === modal) {
        closeEditModal();
    }
});
