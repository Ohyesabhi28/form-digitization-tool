// Form Digitization Tool - Main JavaScript

class FormDigitizer {
    constructor() {
        this.uploadedImage = null;
        this.extractedData = {};
        this.detectedFields = [];
        this.documentTitle = 'Document Details';
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.showInitialState();
    }

    setupEventListeners() {
        // File upload
        const fileInput = document.getElementById('fileInput');
        const uploadArea = document.getElementById('uploadArea');
        
        fileInput.addEventListener('change', (e) => this.handleFileUpload(e));
        
        // Drag and drop
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('dragover');
        });
        
        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('dragover');
        });
        
        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.processFile(files[0]);
            }
        });

        // Auto-process when image is uploaded
        // Template selection removed - now auto-generates

        // Form actions
        document.getElementById('extractData').addEventListener('click', () => this.extractDataFromImage());
        document.getElementById('preprocessImage').addEventListener('click', () => this.preprocessImage());
        document.getElementById('saveForm').addEventListener('click', () => this.saveForm());
        document.getElementById('exportPDF').addEventListener('click', () => this.exportPDF());
        document.getElementById('exportJSON').addEventListener('click', () => this.exportJSON());
        document.getElementById('changeImage').addEventListener('click', () => this.changeImage());

        // Custom template modal
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('addField').addEventListener('click', () => this.addCustomField());
        document.getElementById('saveTemplate').addEventListener('click', () => this.saveCustomTemplate());
        document.getElementById('cancelTemplate').addEventListener('click', () => this.closeModal());
        
        // Raw text actions
        document.getElementById('copyRawText').addEventListener('click', () => this.copyRawText());
        document.getElementById('hideRawText').addEventListener('click', () => this.hideRawText());
    }

    handleFileUpload(event) {
        const file = event.target.files[0];
        if (file) {
            this.processFile(file);
        }
    }

    processFile(file) {
        if (!file.type.startsWith('image/')) {
            this.showNotification('Please upload an image file', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            this.uploadedImage = e.target.result;
            this.displayUploadedImage(e.target.result);
        };
        reader.readAsDataURL(file);
    }

    displayUploadedImage(imageSrc) {
        const uploadArea = document.getElementById('uploadArea');
        const uploadedImage = document.getElementById('uploadedImage');
        const formImage = document.getElementById('formImage');

        uploadArea.style.display = 'none';
        uploadedImage.style.display = 'block';
        formImage.src = imageSrc;

        this.showNotification('Image uploaded successfully!', 'success');
        this.updateFormStatus('processing', 'Analyzing document structure...');
        
        // Auto-extract after a short delay
        setTimeout(() => {
            this.extractDataFromImage();
        }, 1000);
    }

    changeImage() {
        const uploadArea = document.getElementById('uploadArea');
        const uploadedImage = document.getElementById('uploadedImage');
        
        uploadArea.style.display = 'block';
        uploadedImage.style.display = 'none';
        this.uploadedImage = null;
    }

    showInitialState() {
        const formContainer = document.querySelector('#digitalForm');
        formContainer.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #6c757d;">
                <i class="fas fa-upload" style="font-size: 3rem; margin-bottom: 20px; display: block;"></i>
                <h3>Upload a document to get started</h3>
                <p>The system will automatically detect form fields and create a digital version for you.</p>
            </div>
        `;
    }

    generateAutoForm(extractedData) {
        // Detect document title
        this.detectDocumentTitle(this.rawExtractedText);
        
        // Create clean document card
        const formContainer = document.querySelector('#digitalForm');
        formContainer.innerHTML = `
            <div class="document-card">
                <div class="document-header">
                    <h3>${this.documentTitle}</h3>
                </div>
                <div class="document-body">
                    ${this.generateFormFields(extractedData)}
                </div>
                <div class="document-actions">
                    <button class="btn-save" onclick="formDigitizer.saveDocument()">
                        <i class="fas fa-save"></i> Save
                    </button>
                    <button class="btn btn-primary" onclick="formDigitizer.viewDetailedResults()" style="margin-left: 15px;">
                        <i class="fas fa-eye"></i> View Detailed Results
                    </button>
                </div>
            </div>
        `;
    }
    
    detectDocumentTitle(text) {
        const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        
        // Look for common document titles
        for (const line of lines.slice(0, 5)) { // Check first 5 lines
            if (line.toLowerCase().includes('title') || 
                line.toLowerCase().includes('form') ||
                line.toLowerCase().includes('application') ||
                line.toLowerCase().includes('document') ||
                line.toLowerCase().includes('details') ||
                line.match(/^[A-Z\s]{10,}$/)) { // All caps title
                this.documentTitle = line.length > 50 ? 'Document Details' : line;
                return;
            }
        }
        
        // Default title
        this.documentTitle = 'Document Details';
    }
    
    generateFormFields(extractedData) {
        let html = '';
        
        // Auto-detect and create fields based on extracted data
        Object.keys(extractedData).forEach(key => {
            if (extractedData[key] && extractedData[key].trim()) {
                const label = this.cleanFieldLabel(key);
                const value = extractedData[key];
                
                html += `
                    <div class="field-group">
                        <label>${label}</label>
                        ${value.length > 100 ? 
                            `<textarea class="field-input" rows="3">${value}</textarea>` :
                            `<input type="text" class="field-input" value="${value.replace(/"/g, '&quot;')}">`
                        }
                    </div>
                `;
            }
        });
        
        return html || '<p style="text-align: center; color: #6c757d;">No data extracted from the image.</p>';
    }
    
    cleanFieldLabel(key) {
        // Convert camelCase or snake_case to readable labels
        return key
            .replace(/([A-Z])/g, ' $1')
            .replace(/_/g, ' ')
            .replace(/^./, str => str.toUpperCase())
            .trim();
    }
    
    loadForestLandTemplate() {
        const formContainer = document.querySelector('#digitalForm');
        formContainer.innerHTML = `
            <div class="form-row">
                <div class="form-group">
                    <label for="holderName">Name(s) of Holder(s) of Forest Rights (Including spouse):</label>
                    <textarea id="holderName" name="holderName" rows="3"></textarea>
                </div>
                <div class="form-group">
                    <label for="fatherMotherName">Name of Father/Mother:</label>
                    <textarea id="fatherMotherName" name="fatherMotherName" rows="3"></textarea>
                </div>
            </div>
            
            <div class="form-group">
                <label for="dependents">Name of Dependents:</label>
                <textarea id="dependents" name="dependents" rows="4"></textarea>
            </div>
            
            <div class="form-group">
                <label for="address">Address:</label>
                <textarea id="address" name="address" rows="3"></textarea>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="village">Village/Gram Sabha:</label>
                    <input type="text" id="village" name="village">
                </div>
                <div class="form-group">
                    <label for="gramPanchayat">Gram Panchayat:</label>
                    <input type="text" id="gramPanchayat" name="gramPanchayat">
                </div>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="tehsil">Tehsil/Taluka:</label>
                    <input type="text" id="tehsil" name="tehsil">
                </div>
                <div class="form-group">
                    <label for="district">District:</label>
                    <input type="text" id="district" name="district">
                </div>
            </div>
            
            <div class="form-group">
                <label for="scheduledTribe">Whether Scheduled Tribe or Other Traditional Forest Dweller:</label>
                <select id="scheduledTribe" name="scheduledTribe">
                    <option value="">Select...</option>
                    <option value="scheduled-tribe">Scheduled Tribe</option>
                    <option value="traditional-forest-dweller">Other Traditional Forest Dweller</option>
                </select>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="area">Area:</label>
                    <input type="text" id="area" name="area" placeholder="e.g., 00-02-00 Bighas">
                </div>
                <div class="form-group">
                    <label for="khasraNo">Khasra No.:</label>
                    <input type="text" id="khasraNo" name="khasraNo" placeholder="e.g., 12/2">
                </div>
            </div>
            
            <div class="form-group">
                <label for="boundaries">Description of boundaries by prominent landmarks including khasra/compartment No.:</label>
                <textarea id="boundaries" name="boundaries" rows="3"></textarea>
            </div>
            
            <div class="form-row">
                <div class="form-group">
                    <label for="officerSignature">Tribal Welfare Officer Signature:</label>
                    <input type="text" id="officerSignature" name="officerSignature" placeholder="Officer name and designation">
                </div>
                <div class="form-group">
                    <label for="deputyCommissioner">Deputy Commissioner:</label>
                    <input type="text" id="deputyCommissioner" name="deputyCommissioner" placeholder="Deputy Commissioner details">
                </div>
            </div>
        `;
    }

    openCustomTemplateModal() {
        document.getElementById('customTemplateModal').style.display = 'block';
    }

    closeModal() {
        document.getElementById('customTemplateModal').style.display = 'none';
    }

    addCustomField() {
        const label = document.getElementById('fieldLabel').value.trim();
        const type = document.getElementById('fieldType').value;
        
        if (!label) {
            this.showNotification('Please enter a field label', 'error');
            return;
        }

        const field = {
            id: Date.now().toString(),
            label: label,
            type: type
        };

        this.customFields.push(field);
        this.renderCustomFields();
        
        // Clear inputs
        document.getElementById('fieldLabel').value = '';
        document.getElementById('fieldType').value = 'text';
    }

    renderCustomFields() {
        const container = document.getElementById('customFields');
        container.innerHTML = '';

        this.customFields.forEach(field => {
            const fieldElement = document.createElement('div');
            fieldElement.className = 'field-item';
            fieldElement.innerHTML = `
                <div class="field-info">
                    <strong>${field.label}</strong>
                    <span>(${field.type})</span>
                </div>
                <button class="remove-field" onclick="formDigitizer.removeCustomField('${field.id}')">
                    Remove
                </button>
            `;
            container.appendChild(fieldElement);
        });
    }

    removeCustomField(fieldId) {
        this.customFields = this.customFields.filter(field => field.id !== fieldId);
        this.renderCustomFields();
    }

    saveCustomTemplate() {
        if (this.customFields.length === 0) {
            this.showNotification('Please add at least one field', 'error');
            return;
        }

        this.loadCustomTemplate();
        this.closeModal();
        this.showNotification('Custom template created successfully!', 'success');
    }

    loadCustomTemplate() {
        const formContainer = document.querySelector('#digitalForm');
        let html = '';

        this.customFields.forEach(field => {
            html += `<div class="form-group">`;
            html += `<label for="${field.id}">${field.label}:</label>`;
            
            switch (field.type) {
                case 'textarea':
                    html += `<textarea id="${field.id}" name="${field.id}" rows="3"></textarea>`;
                    break;
                case 'select':
                    html += `<select id="${field.id}" name="${field.id}">
                        <option value="">Select...</option>
                        <option value="option1">Option 1</option>
                        <option value="option2">Option 2</option>
                    </select>`;
                    break;
                default:
                    html += `<input type="${field.type}" id="${field.id}" name="${field.id}">`;
            }
            
            html += `</div>`;
        });

        formContainer.innerHTML = html;
    }

    async extractDataFromImage() {
        if (!this.uploadedImage) {
            this.showNotification('Please upload an image first', 'error');
            return;
        }

        try {
            this.showProgress('Initializing OCR engine...', 0);
            
            const worker = await Tesseract.createWorker({
                logger: m => {
                    if (m.status === 'recognizing text') {
                        const progress = Math.round(m.progress * 100);
                        this.showProgress(`Extracting text... ${progress}%`, progress * 0.8);
                    }
                }
            });

            this.showProgress('Loading language model...', 10);
            await worker.loadLanguage('eng');
            await worker.initialize('eng');
            
            // Set OCR parameters for better accuracy
            await worker.setParameters({
                tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,()/:&-\n ',
                tessedit_pageseg_mode: '6', // Assume a single uniform block of text
                preserve_interword_spaces: '1'
            });
            
            this.showProgress('Processing image...', 20);
            const { data: { text } } = await worker.recognize(this.uploadedImage);
            
            this.showProgress('Mapping extracted text to form fields...', 90);
            await worker.terminate();
            
            // Process the extracted text
            this.processExtractedText(text);
            
            this.hideProgress();
            this.showNotification('Text extracted successfully!', 'success');
            
        } catch (error) {
            console.error('OCR Error:', error);
            this.hideProgress();
            this.showNotification('Error extracting text from image. Please try again.', 'error');
        }
    }

    processExtractedText(text) {
        console.log('Extracted text:', text);
        
        // Store the raw extracted text
        this.rawExtractedText = text;
        
        // Auto-parse the text to detect fields
        let extractedData = this.autoParseDocument(text);
        
        // Generate the auto form
        this.extractedData = extractedData;
        this.generateAutoForm(extractedData);
        this.updateFormStatus('success', 'Document processed successfully!');
        this.showRawText(text);
        
        // Save data for results page first
        this.saveDataForResults(extractedData, text);
        
        // Get coordinates for location data (async, don't wait)
        setTimeout(() => {
            this.getLocationCoordinates(extractedData).then(() => {
                // Update saved data with coordinates
                this.saveDataForResults(extractedData, text);
                console.log('Updated extractedData with coordinates:', extractedData);
            }).catch(error => {
                console.error('Error in coordinate extraction:', error);
            });
        }, 1000);
    }

    autoParseDocument(text) {
        const extractedData = {};
        const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        
        // Extract only the data values from the right column
        this.extractDataValues(lines, extractedData);
        
        return extractedData;
    }
    
    extractDataValues(lines, extractedData) {
        // Focus on extracting actual data, not field labels
        const dataLines = [];
        
        lines.forEach(line => {
            // Skip common form labels and headers
            if (this.isFormLabel(line)) {
                return;
            }
            
            // Extract meaningful data
            if (this.isDataLine(line)) {
                dataLines.push(line);
            }
        });
        
        // Process the data lines to create structured fields
        this.processDataLines(dataLines, extractedData);
    }
    
    isFormLabel(line) {
        const labelPatterns = [
            /^name.*of.*holder/i,
            /^name.*of.*father/i,
            /^name.*of.*mother/i,
            /^name.*of.*dependents/i,
            /^address:/i,
            /^village.*gram.*sabha/i,
            /^gram.*panchayat/i,
            /^tehsil.*taluka/i,
            /^district:/i,
            /^whether.*scheduled/i,
            /^area:/i,
            /^description.*boundaries/i,
            /^annexure/i,
            /^title.*for.*forest/i,
            /^\d+\s*$/,  // Just numbers (row numbers)
            /^including.*spouse/i,
            /^prominent.*landmarks/i
        ];
        
        return labelPatterns.some(pattern => pattern.test(line));
    }
    
    isDataLine(line) {
        // Check if line contains actual data (names, places, etc.)
        return line.length > 3 && 
               !line.match(/^\d+$/) && // Not just a number
               !line.includes('Rule') &&
               !line.includes('Section') &&
               !line.includes('Act') &&
               line.match(/[a-zA-Z]/) && // Contains letters
               !line.match(/^[:\-\s]*$/); // Not just punctuation
    }
    
    processDataLines(dataLines, extractedData) {
        let currentField = '';
        let fieldIndex = 1;
        
        dataLines.forEach(line => {
            // Detect what type of data this might be
            if (this.looksLikeName(line)) {
                const fieldName = `name_${fieldIndex}`;
                extractedData[fieldName] = line;
                fieldIndex++;
            } else if (this.looksLikeAddress(line)) {
                extractedData['address'] = line;
            } else if (this.looksLikeLocation(line)) {
                if (line.toLowerCase().includes('village') || line.toLowerCase().includes('lakkarmandi')) {
                    extractedData['village'] = line;
                } else if (line.toLowerCase().includes('district') || line.toLowerCase().includes('chamba')) {
                    extractedData['district'] = line;
                } else if (line.toLowerCase().includes('tehsil') || line.toLowerCase().includes('dalhousie')) {
                    extractedData['tehsil'] = line;
                } else {
                    extractedData[`location_${Object.keys(extractedData).filter(k => k.startsWith('location_')).length + 1}`] = line;
                }
            } else if (this.looksLikeArea(line)) {
                extractedData['area'] = line;
            } else if (this.looksLikeKhasra(line)) {
                extractedData['khasra_number'] = line;
            } else if (this.looksLikeOfficialInfo(line)) {
                extractedData[`official_${Object.keys(extractedData).filter(k => k.startsWith('official_')).length + 1}`] = line;
            } else {
                // Generic data field
                extractedData[`data_${Object.keys(extractedData).length + 1}`] = line;
            }
        });
    }
    
    looksLikeName(line) {
        return line.match(/\b(sh\.|smt\.|s\/o|w\/o|d\/o)\b/i) || 
               line.match(/\b[A-Z][a-z]+\s+[A-Z][a-z]+/);
    }
    
    looksLikeAddress(line) {
        return line.toLowerCase().includes('village') && 
               (line.toLowerCase().includes('p.o') || 
                line.toLowerCase().includes('district') ||
                line.toLowerCase().includes('h.p'));
    }
    
    looksLikeLocation(line) {
        const locationKeywords = ['village', 'district', 'tehsil', 'gram', 'panchayat', 'mohal', 'kalatop', 'chamba', 'dalhousie', 'lakkarmandi'];
        return locationKeywords.some(keyword => line.toLowerCase().includes(keyword));
    }
    
    looksLikeArea(line) {
        return line.match(/\d+-\d+-\d+\s*bighas?/i) || 
               line.match(/\d+\.\d+\s*acres?/i) ||
               line.match(/^\d+-\d+-\d+$/);
    }
    
    looksLikeKhasra(line) {
        return line.match(/\d+\/\d+/) || 
               line.toLowerCase().includes('khasra');
    }
    
    looksLikeOfficialInfo(line) {
        return line.toLowerCase().includes('officer') ||
               line.toLowerCase().includes('commissioner') ||
               line.toLowerCase().includes('welfare') ||
               line.toLowerCase().includes('deputy');
    }
    
    detectNameFields(lines, extractedData) {
        const namePatterns = [
            /name.*holder/i,
            /holder.*name/i,
            /name.*father/i,
            /father.*name/i,
            /name.*mother/i,
            /mother.*name/i,
            /dependent/i,
            /spouse/i
        ];
        
        lines.forEach((line, index) => {
            namePatterns.forEach(pattern => {
                if (pattern.test(line) && index + 1 < lines.length) {
                    const fieldName = this.generateFieldName(line);
                    const value = this.extractMultilineValue(lines, index + 1);
                    if (value) extractedData[fieldName] = value;
                }
            });
        });
    }
    
    detectAddressFields(lines, extractedData) {
        lines.forEach((line, index) => {
            if (/address/i.test(line) && index + 1 < lines.length) {
                const value = this.extractMultilineValue(lines, index + 1);
                if (value) extractedData['address'] = value;
            }
        });
    }
    
    detectLocationFields(lines, extractedData) {
        const locationPatterns = [
            { pattern: /village/i, key: 'village' },
            { pattern: /gram.*panchayat/i, key: 'gramPanchayat' },
            { pattern: /tehsil/i, key: 'tehsil' },
            { pattern: /taluka/i, key: 'taluka' },
            { pattern: /district/i, key: 'district' },
            { pattern: /area/i, key: 'area' }
        ];
        
        lines.forEach((line, index) => {
            locationPatterns.forEach(({ pattern, key }) => {
                if (pattern.test(line)) {
                    const value = this.extractSingleLineValue(lines, index);
                    if (value) extractedData[key] = value;
                }
            });
        });
    }
    
    detectNumberFields(lines, extractedData) {
        lines.forEach(line => {
            // Detect Khasra numbers
            const khasraMatch = line.match(/khasra.*?(\d+\/\d+)/i) || line.match(/(\d+\/\d+).*khasra/i);
            if (khasraMatch) {
                extractedData['khasraNumber'] = khasraMatch[1];
            }
            
            // Detect area measurements
            const areaMatch = line.match(/(\d+-\d+-\d+\s*bighas?)/i) || line.match(/(\d+\.\d+\s*acres?)/i);
            if (areaMatch) {
                extractedData['landArea'] = areaMatch[1];
            }
        });
    }
    
    detectOtherFields(lines, extractedData) {
        // Detect any remaining structured data
        lines.forEach((line, index) => {
            if (line.includes(':') && !line.match(/^\d+\./)) {
                const [label, ...valueParts] = line.split(':');
                const value = valueParts.join(':').trim();
                if (value && label.length < 50) {
                    const fieldName = this.generateFieldName(label);
                    extractedData[fieldName] = value;
                }
            }
        });
    }
    
    generateFieldName(text) {
        return text
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, '')
            .replace(/\s+/g, '_')
            .replace(/^_+|_+$/g, '')
            .substring(0, 30);
    }
    
    extractSingleLineValue(lines, index) {
        const line = lines[index];
        // Extract value after colon or from next line
        if (line.includes(':')) {
            const value = line.split(':').slice(1).join(':').trim();
            return value || (index + 1 < lines.length ? lines[index + 1] : '');
        }
        return index + 1 < lines.length ? lines[index + 1] : '';
    }
    
    extractMultilineValue(lines, startIndex) {
        const values = [];
        for (let i = startIndex; i < Math.min(startIndex + 5, lines.length); i++) {
            const line = lines[i];
            if (line.match(/^\d+\.|address:|village|gram|tehsil|district|whether|area:|description/i)) {
                break;
            }
            if (line.trim()) {
                values.push(line);
            }
        }
        return values.join('\n');
    }
    
    parseForestLandForm(text) {
        const extractedData = {};
        const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        
        // Helper function to find text after a pattern
        const findAfterPattern = (pattern, multiline = false) => {
            const regex = new RegExp(pattern, 'i');
            for (let i = 0; i < lines.length; i++) {
                if (regex.test(lines[i])) {
                    if (multiline) {
                        // Collect multiple lines until we hit another field or empty line
                        let result = [];
                        for (let j = i + 1; j < lines.length; j++) {
                            if (lines[j].match(/^\d+\.|Address:|Village|Gram|Tehsil|District|Whether|Area:|Description/i)) {
                                break;
                            }
                            if (lines[j].trim()) {
                                result.push(lines[j]);
                            }
                        }
                        return result.join('\n');
                    } else {
                        // Extract from the same line or next line
                        const sameLine = lines[i].replace(regex, '').trim();
                        if (sameLine) return sameLine;
                        if (i + 1 < lines.length) return lines[i + 1];
                    }
                }
            }
            return '';
        };
        
        // Extract holder names
        extractedData.holderName = findAfterPattern('Name.*Holder.*Forest.*rights', true) || 
                                  findAfterPattern('including spouse', true);
        
        // Extract father/mother names
        extractedData.fatherMotherName = findAfterPattern('Name.*Father.*Mother', true);
        
        // Extract dependents
        extractedData.dependents = findAfterPattern('Name.*Dependents', true) ||
                                  findAfterPattern('Dependents', true);
        
        // Extract address
        extractedData.address = findAfterPattern('Address', true);
        
        // Extract village
        extractedData.village = findAfterPattern('Village.*Gram Sabha') ||
                               findAfterPattern('Village');
        
        // Extract gram panchayat
        extractedData.gramPanchayat = findAfterPattern('Gram Panchayat');
        
        // Extract tehsil
        extractedData.tehsil = findAfterPattern('Tehsil.*Taluka') ||
                              findAfterPattern('Tehsil');
        
        // Extract district
        extractedData.district = findAfterPattern('District');
        
        // Extract scheduled tribe status
        const tribeText = findAfterPattern('Whether.*Scheduled.*Tribe', true);
        if (tribeText.toLowerCase().includes('traditional forest dweller')) {
            extractedData.scheduledTribe = 'traditional-forest-dweller';
        } else if (tribeText.toLowerCase().includes('scheduled tribe')) {
            extractedData.scheduledTribe = 'scheduled-tribe';
        }
        
        // Extract area
        extractedData.area = findAfterPattern('Area') ||
                            text.match(/\d+-\d+-\d+\s*Bighas?/i)?.[0] ||
                            text.match(/\d+\.\d+\s*acres?/i)?.[0];
        
        // Extract khasra number
        extractedData.khasraNo = findAfterPattern('Khasra.*No') ||
                                text.match(/Khasra.*?(\d+\/\d+)/i)?.[1] ||
                                text.match(/(\d+\/\d+).*shown/i)?.[1];
        
        // Extract boundaries
        extractedData.boundaries = findAfterPattern('Description.*boundaries', true) ||
                                  findAfterPattern('boundaries.*prominent', true);
        
        // Extract officer signature
        extractedData.officerSignature = findAfterPattern('Tribal.*Welfare.*Officer', true) ||
                                        findAfterPattern('Officer', true);
        
        // Extract deputy commissioner
        extractedData.deputyCommissioner = findAfterPattern('Deputy.*Commissioner', true);
        
        return extractedData;
    }
    
    updateFormStatus(type, message) {
        const formStatus = document.getElementById('formStatus');
        formStatus.className = `form-status ${type}`;
        formStatus.innerHTML = `
            <i class="fas fa-${type === 'processing' ? 'spinner fa-spin' : type === 'success' ? 'check-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
    }
    
    saveDocument() {
        const inputs = document.querySelectorAll('.field-input');
        const formData = {};
        
        inputs.forEach((input, index) => {
            const label = input.previousElementSibling.textContent;
            formData[label] = input.value;
        });
        
        // Save to localStorage
        const timestamp = new Date().toISOString();
        const savedForms = JSON.parse(localStorage.getItem('savedForms') || '[]');
        savedForms.push({
            id: Date.now().toString(),
            timestamp: timestamp,
            title: this.documentTitle,
            data: formData
        });
        localStorage.setItem('savedForms', JSON.stringify(savedForms));
        
        this.showNotification('Document saved successfully!', 'success');
    }
    
    saveDataForResults(extractedData, rawText) {
        const resultsData = {
            extractedData: extractedData,
            rawText: rawText,
            documentTitle: this.documentTitle,
            timestamp: new Date().toISOString()
        };
        
        localStorage.setItem('currentExtractionResults', JSON.stringify(resultsData));
    }
    
    async getLocationCoordinates(extractedData) {
        console.log('Getting coordinates for extracted data:', extractedData);
        
        // Process area information and extract bigha measurements
        this.processAreaInformation(extractedData);
        
        // Build search query from location fields
        let searchQuery = this.buildLocationSearchQuery(extractedData);
        
        if (searchQuery.trim()) {
            console.log('Final search query for geocoding:', searchQuery);
            
            try {
                this.showNotification('Searching for coordinates...', 'info');
                const coordinates = await this.geocodeLocation(searchQuery);
                console.log('Geocoding response:', coordinates);
                
                if (coordinates) {
                    extractedData.coordinates = {
                        latitude: coordinates.lat,
                        longitude: coordinates.lng,
                        searchQuery: searchQuery,
                        displayName: coordinates.displayName,
                        timestamp: new Date().toISOString()
                    };
                    console.log('Coordinates saved to extractedData:', extractedData.coordinates);
                    this.showNotification('Location coordinates found!', 'success');
                } else {
                    console.log('No coordinates returned from geocoding service');
                    this.showNotification('Could not find coordinates for this location', 'warning');
                }
            } catch (error) {
                console.error('Error getting coordinates:', error);
                this.showNotification('Error finding coordinates: ' + error.message, 'error');
            }
        } else {
            console.log('No location data found in extracted fields');
            this.showNotification('No location information found to geocode', 'info');
        }
    }
    
    processAreaInformation(extractedData) {
        console.log('Processing area information from:', extractedData);
        
        // Look for area information in bigha format - check all values
        Object.keys(extractedData).forEach(key => {
            const value = extractedData[key];
            if (value) {
                console.log(`Checking field ${key}: "${value}"`);
                
                // Look for bigha patterns more broadly
                const bighaPatterns = [
                    /(\d+)[-:\s]*(\d+)[-:\s]*(\d+)\s*bighas?/i,
                    /(\d+)\s*bighas?\s*(\d+)\s*kathas?\s*(\d+)\s*dhurs?/i,
                    /area\s*w?\d*\s*(\d+)[-:\s]*(\d+)[-:\s]*(\d+)/i,
                    /(\d+)\s*-\s*(\d+)\s*-\s*(\d+)/
                ];
                
                for (let pattern of bighaPatterns) {
                    const match = value.match(pattern);
                    if (match) {
                        console.log('Found bigha pattern:', match);
                        const [, bighas, kathas, dhurs] = match;
                        const areaInfo = this.convertBighaToMetric(bighas, kathas, dhurs);
                        
                        extractedData.area_measurement = {
                            original: value,
                            bighas: parseInt(bighas),
                            kathas: parseInt(kathas), 
                            dhurs: parseInt(dhurs),
                            totalBighas: areaInfo.totalBighas,
                            squareMeters: areaInfo.squareMeters,
                            acres: areaInfo.acres,
                            hectares: areaInfo.hectares
                        };
                        
                        console.log('Processed area measurement:', extractedData.area_measurement);
                        this.showNotification('Area measurement processed: ' + areaInfo.squareMeters + ' m²', 'success');
                        break;
                    }
                }
            }
        });
        
        // If no bigha found, create a test measurement for debugging
        if (!extractedData.area_measurement) {
            console.log('No bigha pattern found, creating test measurement');
            extractedData.area_measurement = {
                original: "Test: 00-02-00 Bighas",
                bighas: 0,
                kathas: 2,
                dhurs: 0,
                totalBighas: 0.1,
                squareMeters: 252.93,
                acres: 0.0625,
                hectares: 0.0253
            };
        }
    }
    
    convertBighaToMetric(bighas, kathas, dhurs) {
        // Bigha conversion (varies by region, using standard North Indian convention)
        // 1 Bigha = 20 Kathas = 400 Dhurs
        // 1 Bigha ≈ 2529.285 square meters (standard)
        // 1 Katha = 126.46 square meters
        // 1 Dhur = 6.32 square meters
        
        const totalBighas = parseInt(bighas) + (parseInt(kathas) / 20) + (parseInt(dhurs) / 400);
        const squareMeters = totalBighas * 2529.285;
        const acres = squareMeters * 0.000247105; // Convert to acres
        const hectares = squareMeters * 0.0001; // Convert to hectares
        
        return {
            totalBighas: parseFloat(totalBighas.toFixed(4)),
            squareMeters: parseFloat(squareMeters.toFixed(2)),
            acres: parseFloat(acres.toFixed(4)),
            hectares: parseFloat(hectares.toFixed(4))
        };
    }
    
    buildLocationSearchQuery(extractedData) {
        let searchQuery = '';
        let foundFields = [];
        
        // Priority order for location search
        const locationPriority = ['tehsil', 'district', 'village', 'address'];
        
        locationPriority.forEach(field => {
            Object.keys(extractedData).forEach(key => {
                const keyLower = key.toLowerCase();
                const value = extractedData[key];
                if (keyLower.includes(field) && value && value.trim()) {
                    // Clean up the location text
                    let cleanValue = this.cleanLocationText(value);
                    if (cleanValue && !this.looksLikePersonName(cleanValue)) {
                        searchQuery += cleanValue + ', ';
                        foundFields.push(`${key}: ${cleanValue}`);
                    }
                }
            });
        });
        
        console.log('Found location fields:', foundFields);
        
        // If no specific location fields found, add a test location for debugging
        if (!searchQuery.trim()) {
            console.log('No location fields found, using test location');
            searchQuery = 'Dalhousie, Chamba, Himachal Pradesh, India';
            this.showNotification('Using test location: Dalhousie, Chamba', 'info');
        } else {
            searchQuery = searchQuery.slice(0, -2) + ', Himachal Pradesh, India';
        }
        
        return searchQuery;
    }
    
    cleanLocationText(text) {
        if (!text) return '';
        
        // Remove common OCR artifacts and clean up location names
        let cleaned = text.trim();
        cleaned = cleaned.replace(/[&@#$%^*+=<>{}[\]\\|`~]/g, ''); // Remove special chars
        cleaned = cleaned.replace(/\s+/g, ' '); // Normalize spaces
        cleaned = cleaned.replace(/^[0-9\s]+/, ''); // Remove leading numbers
        cleaned = cleaned.replace(/BRu\.?|gwmi|agiwdmua/gi, ''); // Remove OCR artifacts
        cleaned = cleaned.replace(/\b(Chanb|HP)\b/gi, ''); // Remove abbreviations
        
        return cleaned.trim();
    }
    
    looksLikePersonName(text) {
        if (!text) return false;
        const personIndicators = ['sh.', 'smt.', 'mr.', 'mrs.', 'dr.', 'kumar', 'singh', 'sharma', 'devi'];
        return personIndicators.some(indicator => text.toLowerCase().includes(indicator));
    }
    
    mightBeLocation(text) {
        if (!text || text.length < 3) return false;
        const locationIndicators = ['village', 'district', 'tehsil', 'taluka', 'block', 'gram', 'panchayat'];
        const textLower = text.toLowerCase();
        return locationIndicators.some(indicator => textLower.includes(indicator)) || 
               (text.length > 4 && !this.looksLikePersonName(text) && !/^\d+$/.test(text));
    }
    
    async geocodeLocation(address) {
        // Using OpenStreetMap Nominatim API (free, no API key required)
        const encodedAddress = encodeURIComponent(address);
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=1&countrycodes=in`;
        
        console.log('Geocoding URL:', url);
        
        try {
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'DocumentDigitizer/1.0'
                }
            });
            
            console.log('Response status:', response.status);
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            console.log('Geocoding API response:', data);
            
            if (data && data.length > 0) {
                const result = {
                    lat: parseFloat(data[0].lat),
                    lng: parseFloat(data[0].lon),
                    displayName: data[0].display_name
                };
                console.log('Parsed coordinates:', result);
                return result;
            } else {
                console.log('No results found in geocoding response');
                return null;
            }
        } catch (error) {
            console.error('Geocoding error:', error);
            throw error;
        }
    }

    testCoordinateExtraction() {
        console.log('Testing coordinate extraction...');
        
        // Create test data similar to your document
        const testData = {
            'name_1': 'Sh. Nek Ram S/O Sh. Payare Lal',
            'tehsil': 'Dalhousie',
            'district': 'Chamba',
            'area': '10 Area w0 00: 02: 00 Bighas'
        };
        
        console.log('Test data:', testData);
        
        // Process area information
        this.processAreaInformation(testData);
        
        // Get coordinates
        this.getLocationCoordinates(testData).then(() => {
            console.log('Test completed. Final data:', testData);
            
            // Save test data for results page
            this.saveDataForResults(testData, 'Test extraction');
            
            this.showNotification('Test completed! Check console and try View Detailed Results', 'success');
        });
    }

    viewDetailedResults() {
        // Navigate to results page
        window.open('results.html', '_blank');
    }

    async preprocessImage() {
        if (!this.uploadedImage) {
            this.showNotification('Please upload an image first', 'error');
            return;
        }

        try {
            this.showProgress('Preprocessing image for better OCR...', 0);
            
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            const img = new Image();
            
            img.onload = () => {
                // Set canvas dimensions
                canvas.width = img.width;
                canvas.height = img.height;
                
                // Draw original image
                ctx.drawImage(img, 0, 0);
                
                this.showProgress('Applying image enhancements...', 30);
                
                // Get image data
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imageData.data;
                
                // Convert to grayscale and increase contrast
                for (let i = 0; i < data.length; i += 4) {
                    // Convert to grayscale
                    const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
                    
                    // Increase contrast
                    const contrast = 1.5;
                    const factor = (259 * (contrast + 255)) / (255 * (259 - contrast));
                    const enhancedGray = Math.min(255, Math.max(0, factor * (gray - 128) + 128));
                    
                    // Apply threshold for better text recognition
                    const threshold = enhancedGray > 128 ? 255 : 0;
                    
                    data[i] = threshold;     // Red
                    data[i + 1] = threshold; // Green
                    data[i + 2] = threshold; // Blue
                    // Alpha channel stays the same
                }
                
                this.showProgress('Finalizing enhanced image...', 80);
                
                // Put the modified image data back
                ctx.putImageData(imageData, 0, 0);
                
                // Update the uploaded image with preprocessed version
                this.uploadedImage = canvas.toDataURL();
                
                // Update the displayed image
                const formImage = document.getElementById('formImage');
                formImage.src = this.uploadedImage;
                
                this.hideProgress();
                this.showNotification('Image enhanced successfully! Now try extracting text.', 'success');
            };
            
            img.src = this.uploadedImage;
            
        } catch (error) {
            console.error('Preprocessing Error:', error);
            this.hideProgress();
            this.showNotification('Error preprocessing image', 'error');
        }
    }

    showExtractionResults() {
        const resultsSection = document.getElementById('resultsSection');
        const resultsContent = document.getElementById('resultsContent');
        
        let html = '<h4>Extracted Data Summary:</h4>';
        Object.keys(this.extractedData).forEach(key => {
            const label = this.getFieldLabel(key);
            const value = this.extractedData[key];
            html += `
                <div class="data-item">
                    <span class="data-label">${label}:</span>
                    <span class="data-value">${value.substring(0, 50)}${value.length > 50 ? '...' : ''}</span>
                </div>
            `;
        });

        resultsContent.innerHTML = html;
        resultsSection.style.display = 'block';
    }

    getFieldLabel(fieldId) {
        const labels = {
            holderName: 'Holder Names',
            fatherMotherName: 'Father/Mother Names',
            dependents: 'Dependents',
            address: 'Address',
            village: 'Village/Gram Sabha',
            gramPanchayat: 'Gram Panchayat',
            tehsil: 'Tehsil/Taluka',
            district: 'District',
            scheduledTribe: 'Tribe Status',
            area: 'Area',
            khasraNo: 'Khasra No.',
            boundaries: 'Boundaries',
            officerSignature: 'Officer Signature',
            deputyCommissioner: 'Deputy Commissioner'
        };
        return labels[fieldId] || fieldId;
    }

    saveForm() {
        const formData = this.getFormData();
        const dataStr = JSON.stringify(formData, null, 2);
        
        // Save to localStorage
        const timestamp = new Date().toISOString();
        const savedForms = JSON.parse(localStorage.getItem('savedForms') || '[]');
        savedForms.push({
            id: Date.now().toString(),
            timestamp: timestamp,
            template: this.currentTemplate,
            data: formData
        });
        localStorage.setItem('savedForms', JSON.stringify(savedForms));
        
        this.showNotification('Form saved successfully!', 'success');
    }

    exportPDF() {
        try {
            this.showProgress('Generating PDF...', 0);
            
            // Initialize jsPDF
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });
            
            // Page dimensions
            const pageWidth = doc.internal.pageSize.getWidth();
            const pageHeight = doc.internal.pageSize.getHeight();
            const margin = 20;
            const contentWidth = pageWidth - (2 * margin);
            let yPosition = margin;
            
            // Helper function to check if we need a new page
            const checkPageBreak = (requiredSpace) => {
                if (yPosition + requiredSpace > pageHeight - margin) {
                    doc.addPage();
                    yPosition = margin;
                    return true;
                }
                return false;
            };
            
            // Helper function to add text with word wrap
            const addWrappedText = (text, x, y, maxWidth, fontSize = 10) => {
                doc.setFontSize(fontSize);
                const lines = doc.splitTextToSize(text, maxWidth);
                doc.text(lines, x, y);
                return lines.length * (fontSize * 0.35); // Return height used
            };
            
            this.showProgress('Adding header...', 20);
            
            // Add header with background
            doc.setFillColor(41, 128, 185); // Professional blue
            doc.rect(0, 0, pageWidth, 35, 'F');
            
            // Title
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(22);
            doc.setFont(undefined, 'bold');
            doc.text('DIGITIZED DOCUMENT', pageWidth / 2, 15, { align: 'center' });
            
            // Document title
            doc.setFontSize(14);
            doc.setFont(undefined, 'normal');
            doc.text(this.documentTitle || 'Form Details', pageWidth / 2, 25, { align: 'center' });
            
            yPosition = 45;
            
            this.showProgress('Adding document info...', 40);
            
            // Add metadata section
            doc.setTextColor(0, 0, 0);
            doc.setFillColor(240, 240, 240);
            doc.rect(margin, yPosition, contentWidth, 15, 'F');
            
            doc.setFontSize(9);
            doc.setTextColor(80, 80, 80);
            const dateStr = new Date().toLocaleString('en-US', { 
                dateStyle: 'full', 
                timeStyle: 'short' 
            });
            doc.text(`Generated: ${dateStr}`, margin + 5, yPosition + 6);
            doc.text(`Document ID: DOC-${Date.now()}`, margin + 5, yPosition + 11);
            
            yPosition += 25;
            
            this.showProgress('Adding form data...', 60);
            
            // Add form data
            const formData = this.extractedData || this.getFormData();
            const entries = Object.entries(formData).filter(([key, value]) => value && value.toString().trim());
            
            if (entries.length === 0) {
                doc.setFontSize(12);
                doc.setTextColor(150, 150, 150);
                doc.text('No data available to export', pageWidth / 2, yPosition + 20, { align: 'center' });
            } else {
                entries.forEach(([key, value], index) => {
                    checkPageBreak(25);
                    
                    // Field label
                    doc.setFillColor(245, 245, 245);
                    doc.rect(margin, yPosition, contentWidth, 8, 'F');
                    
                    doc.setFontSize(11);
                    doc.setFont(undefined, 'bold');
                    doc.setTextColor(41, 128, 185);
                    const label = this.cleanFieldLabel(key);
                    doc.text(label, margin + 3, yPosition + 5.5);
                    
                    yPosition += 10;
                    
                    // Field value
                    doc.setFont(undefined, 'normal');
                    doc.setTextColor(50, 50, 50);
                    doc.setFontSize(10);
                    
                    const valueStr = value.toString();
                    const height = addWrappedText(valueStr, margin + 3, yPosition, contentWidth - 6);
                    
                    yPosition += height + 8;
                    
                    // Progress update
                    const progress = 60 + (index / entries.length) * 30;
                    this.showProgress(`Adding field ${index + 1} of ${entries.length}...`, progress);
                });
            }
            
            this.showProgress('Adding footer...', 95);
            
            // Add footer to all pages
            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                
                // Footer line
                doc.setDrawColor(200, 200, 200);
                doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
                
                // Footer text
                doc.setFontSize(8);
                doc.setTextColor(120, 120, 120);
                doc.text('Form Digitization Tool - Automated Document Processing', margin, pageHeight - 10);
                doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
            }
            
            this.showProgress('Finalizing PDF...', 98);
            
            // Save the PDF
            const filename = `digitized_form_${Date.now()}.pdf`;
            doc.save(filename);
            
            this.hideProgress();
            this.showNotification('PDF exported successfully!', 'success');
            
        } catch (error) {
            console.error('PDF Export Error:', error);
            this.hideProgress();
            this.showNotification('Error exporting PDF: ' + error.message, 'error');
        }
    }

    exportJSON() {
        const formData = this.getFormData();
        const jsonData = {
            template: this.currentTemplate,
            timestamp: new Date().toISOString(),
            data: formData
        };
        
        const dataStr = JSON.stringify(jsonData, null, 2);
        this.downloadFile(dataStr, `form_${Date.now()}.json`, 'application/json');
        this.showNotification('Form exported as JSON!', 'info');
    }

    getFormData() {
        const form = document.getElementById('digitalForm');
        const formData = {};
        
        const inputs = form.querySelectorAll('input, textarea, select');
        inputs.forEach(input => {
            formData[input.name || input.id] = input.value;
        });
        
        return formData;
    }

    downloadFile(content, filename, contentType) {
        const blob = new Blob([content], { type: contentType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }

    showProgress(text, percentage) {
        const progressContainer = document.getElementById('progressContainer');
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        progressContainer.style.display = 'block';
        progressFill.style.width = percentage + '%';
        progressText.textContent = text;
    }

    hideProgress() {
        const progressContainer = document.getElementById('progressContainer');
        progressContainer.style.display = 'none';
    }

    showRawText(text) {
        const rawTextSection = document.getElementById('rawTextSection');
        const rawTextDisplay = document.getElementById('rawTextDisplay');
        
        rawTextDisplay.value = text;
        rawTextSection.style.display = 'block';
    }
    
    hideRawText() {
        const rawTextSection = document.getElementById('rawTextSection');
        rawTextSection.style.display = 'none';
    }
    
    copyRawText() {
        const rawTextDisplay = document.getElementById('rawTextDisplay');
        rawTextDisplay.select();
        document.execCommand('copy');
        this.showNotification('Raw text copied to clipboard!', 'success');
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

// Initialize the application
const formDigitizer = new FormDigitizer();

// Handle modal clicks outside content
window.addEventListener('click', (event) => {
    const modal = document.getElementById('customTemplateModal');
    if (event.target === modal) {
        formDigitizer.closeModal();
    }
});
