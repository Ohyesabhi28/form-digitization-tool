class AreaCoordinateExtractor {
    constructor() {
        this.bighaToAcreRatio = 0.618; // 1 bigha = 0.618 acres (varies by region)
        this.bighaToSqMeterRatio = 2500; // 1 bigha ≈ 2500 sq meters (approximate)
    }

    /**
     * Extract area measurements from OCR text
     * Looks for patterns like "00-02-00 bigha" or variations
     */
    extractAreaMeasurements(text) {
        console.log('Extracting area measurements from text...');
        
        const areaPatterns = [
            // Standard bigha format: 00-02-00 bigha
            /(\d{1,2}[-:\s]*\d{1,2}[-:\s]*\d{1,2})\s*(?:bigha|baiga)/gi,
            // Alternative formats
            /(\d+\.\d+)\s*(?:bigha|baiga)/gi,
            /(\d+)\s*(?:bigha|baiga)/gi,
            // With additional text
            /area[:\s]*(\d{1,2}[-:\s]*\d{1,2}[-:\s]*\d{1,2})\s*(?:bigha|baiga)/gi,
            /measurement[:\s]*(\d{1,2}[-:\s]*\d{1,2}[-:\s]*\d{1,2})\s*(?:bigha|baiga)/gi
        ];

        const extractedAreas = [];
        const lines = text.split('\n');

        lines.forEach((line, index) => {
            const lineLower = line.toLowerCase();
            
            // Check if line contains bigha/baiga
            if (lineLower.includes('bigha') || lineLower.includes('baiga')) {
                console.log(`Found potential area line ${index}: "${line}"`);
                
                areaPatterns.forEach(pattern => {
                    const matches = line.match(pattern);
                    if (matches) {
                        matches.forEach(match => {
                            const areaData = this.parseAreaMeasurement(match, line);
                            if (areaData) {
                                extractedAreas.push({
                                    ...areaData,
                                    originalLine: line,
                                    lineNumber: index + 1
                                });
                            }
                        });
                    }
                });
            }
        });

        console.log('Extracted areas:', extractedAreas);
        return extractedAreas;
    }

    /**
     * Parse individual area measurement string
     */
    parseAreaMeasurement(matchText, fullLine) {
        console.log('Parsing area measurement:', matchText);
        
        // Extract the numeric part
        const numericMatch = matchText.match(/(\d{1,2}[-:\s]*\d{1,2}[-:\s]*\d{1,2}|\d+\.\d+|\d+)/i);
        if (!numericMatch) return null;

        const measurement = numericMatch[1];
        const unit = matchText.toLowerCase().includes('baiga') ? 'baiga' : 'bigha';

        // Parse different formats
        let bighaValue = 0;
        
        if (measurement.includes('-') || measurement.includes(':')) {
            // Format: 00-02-00 (bigha-biswa-biswansi)
            const parts = measurement.split(/[-:]/).map(p => parseInt(p.trim()) || 0);
            if (parts.length >= 3) {
                // 1 bigha = 20 biswa, 1 biswa = 20 biswansi
                bighaValue = parts[0] + (parts[1] / 20) + (parts[2] / 400);
            } else if (parts.length === 2) {
                bighaValue = parts[0] + (parts[1] / 20);
            } else {
                bighaValue = parts[0];
            }
        } else if (measurement.includes('.')) {
            // Decimal format
            bighaValue = parseFloat(measurement);
        } else {
            // Whole number
            bighaValue = parseInt(measurement);
        }

        const conversions = this.convertBighaToOtherUnits(bighaValue);

        return {
            originalMeasurement: measurement,
            unit: unit,
            bighaValue: bighaValue,
            conversions: conversions,
            formatted: `${bighaValue.toFixed(3)} ${unit}`
        };
    }

    /**
     * Convert bigha to other units
     */
    convertBighaToOtherUnits(bighaValue) {
        return {
            acres: (bighaValue * this.bighaToAcreRatio).toFixed(3),
            squareMeters: Math.round(bighaValue * this.bighaToSqMeterRatio),
            squareFeet: Math.round(bighaValue * this.bighaToSqMeterRatio * 10.764),
            hectares: (bighaValue * this.bighaToSqMeterRatio / 10000).toFixed(4)
        };
    }

    /**
     * Extract complete address from OCR text
     */
    extractCompleteAddress(text) {
        console.log('Extracting complete address from text...');
        
        const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        const addressComponents = {
            village: null,
            tehsil: null,
            district: null,
            state: null,
            pincode: null,
            fullAddress: null
        };

        const addressLines = [];

        lines.forEach((line, index) => {
            const lineLower = line.toLowerCase();
            
            // Village/Gram identification
            if ((lineLower.includes('village') || lineLower.includes('gram')) && 
                !lineLower.includes('panchayat') && !lineLower.includes('sabha')) {
                addressComponents.village = line;
                addressLines.push(line);
                console.log('Found village:', line);
            }
            
            // Tehsil identification
            if (lineLower.includes('tehsil') || lineLower.includes('taluka')) {
                addressComponents.tehsil = line;
                addressLines.push(line);
                console.log('Found tehsil:', line);
            }
            
            // District identification
            if (lineLower.includes('district') || lineLower.includes('chamba') || lineLower.includes('kangra')) {
                addressComponents.district = line;
                addressLines.push(line);
                console.log('Found district:', line);
            }
            
            // State identification
            if (lineLower.includes('himachal') || lineLower.includes('h.p') || lineLower.includes('hp')) {
                addressComponents.state = line;
                addressLines.push(line);
                console.log('Found state:', line);
            }
            
            // Pincode identification
            const pincodeMatch = line.match(/\b\d{6}\b/);
            if (pincodeMatch) {
                addressComponents.pincode = pincodeMatch[0];
                console.log('Found pincode:', pincodeMatch[0]);
            }
            
            // General address patterns
            if (lineLower.includes('p.o') || lineLower.includes('post office') ||
                lineLower.includes('block') || lineLower.includes('subdivision')) {
                addressLines.push(line);
            }
        });

        // Create full address string
        const fullAddressParts = [];
        if (addressComponents.village) fullAddressParts.push(addressComponents.village);
        if (addressComponents.tehsil) fullAddressParts.push(addressComponents.tehsil);
        if (addressComponents.district) fullAddressParts.push(addressComponents.district);
        if (addressComponents.state) fullAddressParts.push(addressComponents.state);
        if (addressComponents.pincode) fullAddressParts.push(addressComponents.pincode);

        addressComponents.fullAddress = fullAddressParts.join(', ');
        
        console.log('Extracted address components:', addressComponents);
        return addressComponents;
    }

    /**
     * Get coordinates for extracted address
     */
    async getCoordinatesForAddress(addressComponents) {
        console.log('Getting coordinates for address...');
        
        const searchQueries = this.buildSearchQueries(addressComponents);
        
        for (let query of searchQueries) {
            try {
                console.log('Trying geocoding query:', query);
                const coordinates = await this.geocodeAddress(query);
                
                if (coordinates) {
                    return {
                        ...coordinates,
                        searchQuery: query,
                        addressComponents: addressComponents
                    };
                }
            } catch (error) {
                console.error('Geocoding failed for query:', query, error);
                continue;
            }
        }
        
        console.log('All geocoding attempts failed');
        return null;
    }

    /**
     * Build multiple search queries from address components
     */
    buildSearchQueries(addressComponents) {
        const queries = [];
        
        // Full address
        if (addressComponents.fullAddress) {
            queries.push(addressComponents.fullAddress);
        }
        
        // Village + District + State
        if (addressComponents.village && addressComponents.district) {
            queries.push(`${addressComponents.village}, ${addressComponents.district}, Himachal Pradesh, India`);
        }
        
        // Tehsil + District + State
        if (addressComponents.tehsil && addressComponents.district) {
            queries.push(`${addressComponents.tehsil}, ${addressComponents.district}, Himachal Pradesh, India`);
        }
        
        // District + State
        if (addressComponents.district) {
            queries.push(`${addressComponents.district}, Himachal Pradesh, India`);
        }
        
        // Fallback queries for common locations
        queries.push('Dalhousie, Chamba, Himachal Pradesh, India');
        queries.push('Chamba, Himachal Pradesh, India');
        
        return queries;
    }

    /**
     * Geocode address using OpenStreetMap Nominatim
     */
    async geocodeAddress(address) {
        const encodedAddress = encodeURIComponent(address);
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=1&countrycodes=in`;
        
        try {
            const response = await fetch(url, {
                headers: {
                    'User-Agent': 'DocumentDigitizer/1.0'
                }
            });
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data && data.length > 0) {
                return {
                    latitude: parseFloat(data[0].lat),
                    longitude: parseFloat(data[0].lon),
                    displayName: data[0].display_name,
                    confidence: data[0].importance || 0.5
                };
            }
            
            return null;
        } catch (error) {
            console.error('Geocoding error:', error);
            throw error;
        }
    }

    /**
     * Process complete document for area and coordinates
     */
    async processDocument(ocrText) {
        console.log('Processing document for area and coordinates...');
        
        const results = {
            areas: [],
            address: null,
            coordinates: null,
            processingTime: Date.now()
        };
        
        try {
            // Extract area measurements
            results.areas = this.extractAreaMeasurements(ocrText);
            
            // Extract address
            results.address = this.extractCompleteAddress(ocrText);
            
            // Get coordinates
            if (results.address) {
                results.coordinates = await this.getCoordinatesForAddress(results.address);
            }
            
            results.processingTime = Date.now() - results.processingTime;
            console.log('Document processing completed:', results);
            
            return results;
            
        } catch (error) {
            console.error('Error processing document:', error);
            results.error = error.message;
            return results;
        }
    }

    /**
     * Format results for display
     */
    formatResults(results) {
        let formatted = '=== AREA AND COORDINATE EXTRACTION RESULTS ===\n\n';
        
        // Area measurements
        if (results.areas && results.areas.length > 0) {
            formatted += 'AREA MEASUREMENTS:\n';
            results.areas.forEach((area, index) => {
                formatted += `${index + 1}. ${area.formatted}\n`;
                formatted += `   Original: "${area.originalMeasurement}" (Line ${area.lineNumber})\n`;
                formatted += `   Conversions:\n`;
                formatted += `     - Acres: ${area.conversions.acres}\n`;
                formatted += `     - Square Meters: ${area.conversions.squareMeters}\n`;
                formatted += `     - Square Feet: ${area.conversions.squareFeet}\n`;
                formatted += `     - Hectares: ${area.conversions.hectares}\n\n`;
            });
        } else {
            formatted += 'AREA MEASUREMENTS: None found\n\n';
        }
        
        // Address
        if (results.address) {
            formatted += 'ADDRESS COMPONENTS:\n';
            if (results.address.village) formatted += `Village: ${results.address.village}\n`;
            if (results.address.tehsil) formatted += `Tehsil: ${results.address.tehsil}\n`;
            if (results.address.district) formatted += `District: ${results.address.district}\n`;
            if (results.address.state) formatted += `State: ${results.address.state}\n`;
            if (results.address.pincode) formatted += `Pincode: ${results.address.pincode}\n`;
            if (results.address.fullAddress) formatted += `Full Address: ${results.address.fullAddress}\n\n`;
        } else {
            formatted += 'ADDRESS: Not found\n\n';
        }
        
        // Coordinates
        if (results.coordinates) {
            formatted += 'COORDINATES:\n';
            formatted += `Latitude: ${results.coordinates.latitude}\n`;
            formatted += `Longitude: ${results.coordinates.longitude}\n`;
            formatted += `Location: ${results.coordinates.displayName}\n`;
            formatted += `Search Query: ${results.coordinates.searchQuery}\n`;
            formatted += `Confidence: ${results.coordinates.confidence}\n\n`;
        } else {
            formatted += 'COORDINATES: Not found\n\n';
        }
        
        formatted += `Processing Time: ${results.processingTime}ms\n`;
        
        return formatted;
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AreaCoordinateExtractor;
}
