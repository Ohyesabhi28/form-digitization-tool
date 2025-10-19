class PreciseCoordinateExtractor {
    constructor() {
        this.uploadedImage = null;
        this.extractedData = null;
        this.maps = [];
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        const fileInput = document.getElementById('fileInput');
        const uploadSection = document.getElementById('uploadSection');
        const extractBtn = document.getElementById('extractBtn');

        fileInput.addEventListener('change', (e) => this.handleFileUpload(e));
        extractBtn.addEventListener('click', () => this.extractCoordinates());

        // Drag and drop
        uploadSection.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadSection.classList.add('dragover');
        });

        uploadSection.addEventListener('dragleave', () => {
            uploadSection.classList.remove('dragover');
        });

        uploadSection.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadSection.classList.remove('dragover');
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                this.processFile(files[0]);
            }
        });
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
            this.showImagePreview(e.target.result);
            document.getElementById('extractBtn').style.display = 'inline-block';
            this.showNotification('Image uploaded successfully!', 'success');
        };
        reader.readAsDataURL(file);
    }

    showImagePreview(imageSrc) {
        const preview = document.getElementById('imagePreview');
        const img = document.getElementById('previewImg');
        img.src = imageSrc;
        preview.style.display = 'block';
    }

    async extractCoordinates() {
        if (!this.uploadedImage) {
            this.showNotification('Please upload an image first', 'error');
            return;
        }

        this.showLoading('Initializing OCR engine...');
        this.showProgress(10);

        try {
            // OCR Extraction
            const worker = await Tesseract.createWorker({
                logger: m => {
                    if (m.status === 'recognizing text') {
                        const progress = Math.round(m.progress * 50) + 10;
                        this.showProgress(progress);
                        this.updateLoadingText(`Extracting text... ${Math.round(m.progress * 100)}%`);
                    }
                }
            });

            await worker.loadLanguage('eng');
            await worker.initialize('eng');
            
            await worker.setParameters({
                tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,()/:&-\n ',
                tessedit_pageseg_mode: '6',
                preserve_interword_spaces: '1'
            });

            this.updateLoadingText('Processing image with OCR...');
            const { data: { text } } = await worker.recognize(this.uploadedImage);
            await worker.terminate();

            this.showProgress(60);
            this.updateLoadingText('Analyzing extracted text...');

            // Process with high precision
            const results = await this.processWithPrecision(text);
            
            this.showProgress(100);
            this.hideLoading();
            
            this.displayResults(results);
            this.showNotification('Coordinate extraction completed!', 'success');

        } catch (error) {
            console.error('Extraction error:', error);
            this.hideLoading();
            this.showNotification('Error extracting coordinates: ' + error.message, 'error');
        }
    }

    async processWithPrecision(text) {
        console.log('Processing text with high precision:', text);
        
        const results = {
            coordinates: [],
            areas: [],
            addresses: [],
            confidence: 0
        };

        // Extract areas with bigha patterns
        results.areas = this.extractPreciseAreas(text);
        
        // Extract addresses with high precision
        results.addresses = this.extractPreciseAddresses(text);
        
        // Get coordinates from multiple sources
        for (let address of results.addresses) {
            const coords = await this.getMultiSourceCoordinates(address);
            if (coords) {
                results.coordinates.push(coords);
            }
        }

        // Calculate overall confidence
        results.confidence = this.calculateConfidence(results);
        
        return results;
    }

    extractPreciseAreas(text) {
        const areas = [];
        const lines = text.split('\n');
        
        const patterns = [
            /(\d{1,2}[-:\s]*\d{1,2}[-:\s]*\d{1,2})\s*(?:bigha|baiga)/gi,
            /(\d+\.\d+)\s*(?:bigha|baiga)/gi,
            /area[:\s]*(\d{1,2}[-:\s]*\d{1,2}[-:\s]*\d{1,2})\s*(?:bigha|baiga)/gi
        ];

        lines.forEach((line, index) => {
            patterns.forEach(pattern => {
                const matches = [...line.matchAll(pattern)];
                matches.forEach(match => {
                    const areaData = this.parseAreaWithPrecision(match[1], line);
                    if (areaData) {
                        areas.push({
                            ...areaData,
                            originalLine: line,
                            lineNumber: index + 1,
                            confidence: this.calculateAreaConfidence(line)
                        });
                    }
                });
            });
        });

        return areas;
    }

    parseAreaWithPrecision(measurement, fullLine) {
        let bighaValue = 0;
        
        if (measurement.includes('-') || measurement.includes(':')) {
            const parts = measurement.split(/[-:]/).map(p => parseInt(p.trim()) || 0);
            if (parts.length >= 3) {
                bighaValue = parts[0] + (parts[1] / 20) + (parts[2] / 400);
            } else if (parts.length === 2) {
                bighaValue = parts[0] + (parts[1] / 20);
            } else {
                bighaValue = parts[0];
            }
        } else {
            bighaValue = parseFloat(measurement) || 0;
        }

        return {
            original: measurement,
            bigha: bighaValue,
            acres: (bighaValue * 0.618).toFixed(4),
            squareMeters: Math.round(bighaValue * 2500),
            squareFeet: Math.round(bighaValue * 26910),
            hectares: (bighaValue * 0.25).toFixed(4)
        };
    }

    extractPreciseAddresses(text) {
        const addresses = [];
        const lines = text.split('\n').filter(line => line.trim().length > 0);
        
        const addressData = {
            village: null,
            tehsil: null,
            district: null,
            state: null,
            pincode: null
        };

        lines.forEach(line => {
            const lineLower = line.toLowerCase();
            
            if (lineLower.includes('village') || lineLower.includes('gram')) {
                addressData.village = line.trim();
            }
            if (lineLower.includes('tehsil') || lineLower.includes('dalhousie')) {
                addressData.tehsil = line.trim();
            }
            if (lineLower.includes('district') || lineLower.includes('chamba')) {
                addressData.district = line.trim();
            }
            if (lineLower.includes('himachal') || lineLower.includes('h.p')) {
                addressData.state = line.trim();
            }
            
            const pincodeMatch = line.match(/\b\d{6}\b/);
            if (pincodeMatch) {
                addressData.pincode = pincodeMatch[0];
            }
        });

        // Create multiple address variations for better accuracy
        const variations = this.createAddressVariations(addressData);
        return variations;
    }

    createAddressVariations(addressData) {
        const variations = [];
        
        // Full address
        const fullParts = [];
        if (addressData.village) fullParts.push(addressData.village);
        if (addressData.tehsil) fullParts.push(addressData.tehsil);
        if (addressData.district) fullParts.push(addressData.district);
        fullParts.push('Himachal Pradesh, India');
        
        variations.push({
            type: 'full',
            address: fullParts.join(', '),
            components: addressData,
            priority: 1
        });

        // District level
        if (addressData.district) {
            variations.push({
                type: 'district',
                address: `${addressData.district}, Himachal Pradesh, India`,
                components: addressData,
                priority: 2
            });
        }

        // Tehsil level
        if (addressData.tehsil) {
            variations.push({
                type: 'tehsil',
                address: `${addressData.tehsil}, Himachal Pradesh, India`,
                components: addressData,
                priority: 3
            });
        }

        // Fallback
        variations.push({
            type: 'fallback',
            address: 'Dalhousie, Chamba, Himachal Pradesh, India',
            components: addressData,
            priority: 4
        });

        return variations.sort((a, b) => a.priority - b.priority);
    }

    async getMultiSourceCoordinates(addressObj) {
        const services = [
            {
                name: 'Nominatim',
                url: `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(addressObj.address)}&limit=3&countrycodes=in&addressdetails=1`,
                headers: { 'User-Agent': 'PreciseCoordinateExtractor/1.0' }
            },
            {
                name: 'Photon',
                url: `https://photon.komoot.io/api/?q=${encodeURIComponent(addressObj.address)}&limit=3`,
                headers: {}
            }
        ];

        for (let service of services) {
            try {
                const response = await fetch(service.url, { headers: service.headers });
                if (!response.ok) continue;

                const data = await response.json();
                const result = this.parseServiceResponse(data, service.name, addressObj);
                
                if (result) {
                    return result;
                }
            } catch (error) {
                console.error(`${service.name} error:`, error);
                continue;
            }
        }

        return null;
    }

    parseServiceResponse(data, serviceName, addressObj) {
        let result = null;

        if (serviceName === 'Nominatim' && data && data.length > 0) {
            const best = data[0];
            result = {
                latitude: parseFloat(best.lat),
                longitude: parseFloat(best.lon),
                displayName: best.display_name,
                accuracy: this.calculateAccuracy(best, addressObj),
                source: 'Nominatim',
                addressType: addressObj.type,
                boundingBox: best.boundingbox,
                importance: best.importance || 0.5
            };
        } else if (serviceName === 'Photon' && data && data.features && data.features.length > 0) {
            const best = data.features[0];
            result = {
                latitude: best.geometry.coordinates[1],
                longitude: best.geometry.coordinates[0],
                displayName: best.properties.name || addressObj.address,
                accuracy: this.calculateAccuracy(best.properties, addressObj),
                source: 'Photon',
                addressType: addressObj.type,
                importance: 0.6
            };
        }

        return result;
    }

    calculateAccuracy(apiResult, addressObj) {
        let score = 0.5; // Base score
        
        if (addressObj.type === 'full') score += 0.3;
        else if (addressObj.type === 'district') score += 0.2;
        else if (addressObj.type === 'tehsil') score += 0.1;
        
        if (apiResult.importance) score += apiResult.importance * 0.2;
        
        return Math.min(score, 1.0);
    }

    calculateAreaConfidence(line) {
        let confidence = 0.5;
        
        if (line.toLowerCase().includes('area')) confidence += 0.2;
        if (line.match(/\d{1,2}[-:]\d{1,2}[-:]\d{1,2}/)) confidence += 0.3;
        
        return Math.min(confidence, 1.0);
    }

    calculateConfidence(results) {
        let totalConfidence = 0;
        let count = 0;
        
        results.coordinates.forEach(coord => {
            totalConfidence += coord.accuracy;
            count++;
        });
        
        results.areas.forEach(area => {
            totalConfidence += area.confidence;
            count++;
        });
        
        return count > 0 ? totalConfidence / count : 0;
    }

    displayResults(results) {
        const resultsSection = document.getElementById('resultsSection');
        const coordinateResults = document.getElementById('coordinateResults');
        const areaResults = document.getElementById('areaResults');
        
        resultsSection.style.display = 'block';
        
        // Display coordinates
        coordinateResults.innerHTML = '';
        results.coordinates.forEach((coord, index) => {
            const card = this.createCoordinateCard(coord, index);
            coordinateResults.appendChild(card);
        });
        
        // Display areas
        areaResults.innerHTML = '';
        if (results.areas.length > 0) {
            const areaCard = this.createAreaCard(results.areas);
            areaResults.appendChild(areaCard);
        }
    }

    createCoordinateCard(coord, index) {
        const card = document.createElement('div');
        card.className = 'coordinate-card';
        
        const accuracyClass = coord.accuracy > 0.8 ? 'accuracy-high' : 
                             coord.accuracy > 0.6 ? 'accuracy-medium' : 'accuracy-low';
        
        card.innerHTML = `
            <div class="coordinate-header">
                <div class="coordinate-title">📍 Precise Location ${index + 1}</div>
                <div class="accuracy-badge ${accuracyClass}">
                    ${Math.round(coord.accuracy * 100)}% Accuracy
                </div>
            </div>
            
            <div class="coordinate-details">
                <div class="detail-item">
                    <div class="detail-label">🌐 Latitude</div>
                    <div class="detail-value">
                        ${coord.latitude.toFixed(8)}
                        <button class="copy-btn" onclick="this.copyToClipboard('${coord.latitude.toFixed(8)}')">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">🌐 Longitude</div>
                    <div class="detail-value">
                        ${coord.longitude.toFixed(8)}
                        <button class="copy-btn" onclick="this.copyToClipboard('${coord.longitude.toFixed(8)}')">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">📋 Lat, Lng Pair</div>
                    <div class="detail-value">
                        ${coord.latitude.toFixed(8)}, ${coord.longitude.toFixed(8)}
                        <button class="copy-btn" onclick="this.copyToClipboard('${coord.latitude.toFixed(8)}, ${coord.longitude.toFixed(8)}')">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                </div>
                
                <div class="detail-item">
                    <div class="detail-label">🔍 Source</div>
                    <div class="detail-value">${coord.source} (${coord.addressType})</div>
                </div>
            </div>
            
            <div class="detail-item" style="margin-top: 15px;">
                <div class="detail-label">📍 Full Address</div>
                <div class="detail-value" style="font-family: inherit; font-size: 0.95em;">
                    ${coord.displayName}
                </div>
            </div>
            
            <div class="map-container" id="map-${index}"></div>
        `;
        
        // Initialize map after card is added to DOM
        setTimeout(() => {
            this.initializeMap(`map-${index}`, coord);
        }, 100);
        
        return card;
    }

    createAreaCard(areas) {
        const card = document.createElement('div');
        card.className = 'area-section';
        
        let areaHTML = '<div class="area-title"><i class="fas fa-ruler-combined"></i> Area Measurements</div>';
        
        areas.forEach((area, index) => {
            areaHTML += `
                <div style="margin-bottom: 20px; padding: 15px; background: white; border-radius: 8px;">
                    <h4>📏 Measurement ${index + 1}: ${area.original} ${area.original.includes('baiga') ? 'baiga' : 'bigha'}</h4>
                    <div class="area-conversions">
                        <div class="conversion-item">
                            <div class="conversion-value">${area.bigha.toFixed(3)}</div>
                            <div class="conversion-unit">Bigha</div>
                        </div>
                        <div class="conversion-item">
                            <div class="conversion-value">${area.acres}</div>
                            <div class="conversion-unit">Acres</div>
                        </div>
                        <div class="conversion-item">
                            <div class="conversion-value">${area.squareMeters.toLocaleString()}</div>
                            <div class="conversion-unit">Sq Meters</div>
                        </div>
                        <div class="conversion-item">
                            <div class="conversion-value">${area.squareFeet.toLocaleString()}</div>
                            <div class="conversion-unit">Sq Feet</div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        card.innerHTML = areaHTML;
        return card;
    }

    initializeMap(containerId, coord) {
        try {
            const map = L.map(containerId).setView([coord.latitude, coord.longitude], 15);
            
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(map);
            
            const marker = L.marker([coord.latitude, coord.longitude])
                .addTo(map)
                .bindPopup(`
                    <b>Precise Location</b><br>
                    Lat: ${coord.latitude.toFixed(8)}<br>
                    Lng: ${coord.longitude.toFixed(8)}<br>
                    Source: ${coord.source}
                `);
                
            this.maps.push(map);
        } catch (error) {
            console.error('Error initializing map:', error);
        }
    }

    copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            this.showNotification('Copied to clipboard!', 'success');
        }).catch(err => {
            console.error('Failed to copy:', err);
            this.showNotification('Failed to copy', 'error');
        });
    }

    showLoading(text) {
        document.getElementById('loadingSection').style.display = 'block';
        document.getElementById('progressBar').style.display = 'block';
        document.getElementById('loadingText').textContent = text;
    }

    hideLoading() {
        document.getElementById('loadingSection').style.display = 'none';
        document.getElementById('progressBar').style.display = 'none';
    }

    updateLoadingText(text) {
        document.getElementById('loadingText').textContent = text;
    }

    showProgress(percentage) {
        document.getElementById('progressFill').style.width = percentage + '%';
    }

    showNotification(message, type) {
        const notification = document.getElementById('notification');
        notification.textContent = message;
        notification.className = `notification ${type} show`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
}

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    window.extractor = new PreciseCoordinateExtractor();
    
    // Add global copy function
    window.copyToClipboard = (text) => {
        navigator.clipboard.writeText(text).then(() => {
            window.extractor.showNotification('Copied to clipboard!', 'success');
        });
    };
});
