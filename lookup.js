// Google Apps Script for looking up volunteers and cases
// Deploy as: clasp deploy, then deploy as web app

const SHEET_URL = "https://docs.google.com/spreadsheets/d/1NJLJw3T2YtqkOCOXm5KFPqTUJZXaB2LgRIddOxDPBro/edit?gid=397834522#gid=397834522";
const CASE_SHEET_URL = "https://docs.google.com/spreadsheets/d/1cObm1Qq-jS9RwW15Zc7G7DUrXg091EQAoJsppUNTg3U/edit?gid=0#gid=0";
const VOLUNTEER_SHEET_NAME = "Volunteer Masterlist";
const CASE_SHEET_NAME = "Cases";
// NOTE: This implementation does NOT rely on Apps Script's Maps service.
// It uses OneMap (Singapore) geocoding + straight-line distance to rank volunteers.

//some changes

/**
 * Web app entry point - serves the UI
 */
function doGet() {
  const html = `
    <style>
      body {
        font-family: Arial, sans-serif;
        padding: 20px;
        background-color: #f5f5f5;
      }
      .container {
        background-color: white;
        padding: 20px;
        border-radius: 8px;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        max-width: 800px;
        margin: 0 auto;
      }
      h2 {
        color: #333;
        margin-top: 0;
      }
      h3 {
        color: #555;
        margin-top: 20px;
        margin-bottom: 15px;
      }
      .tabs {
        display: flex;
        gap: 10px;
        margin-bottom: 20px;
        border-bottom: 2px solid #ddd;
      }
      .tab-button {
        padding: 12px 20px;
        border: none;
        background-color: transparent;
        cursor: pointer;
        font-weight: bold;
        font-size: 14px;
        border-bottom: 3px solid transparent;
        color: #666;
        transition: all 0.3s;
      }
      .tab-button:hover {
        color: #4CAF50;
      }
      .tab-button.active {
        color: #4CAF50;
        border-bottom-color: #4CAF50;
      }
      .tab-content {
        display: none;
      }
      .tab-content.active {
        display: block;
      }
      .form-group {
        margin-bottom: 15px;
      }
      label {
        display: block;
        margin-bottom: 5px;
        color: #666;
        font-weight: bold;
        font-size: 14px;
      }
      input[type="text"], select {
        width: 100%;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 4px;
        box-sizing: border-box;
        font-size: 14px;
      }
      button {
        background-color: #4CAF50;
        color: white;
        padding: 10px 20px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
        width: 100%;
        margin-top: 10px;
      }
      button:hover {
        background-color: #45a049;
      }
      .result {
        margin-top: 20px;
        padding: 15px;
        border-left: 4px solid #4CAF50;
        background-color: #f0f8f0;
        border-radius: 4px;
        display: none;
      }
      .result.error {
        border-left-color: #f44336;
        background-color: #ffebee;
      }
      .result h3 {
        margin-top: 0;
        color: #333;
      }
      .result-content {
        color: #666;
        line-height: 1.6;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 10px;
      }
      td {
        padding: 8px;
        border-bottom: 1px solid #ddd;
      }
      td:first-child {
        font-weight: bold;
        width: 30%;
        background-color: #f9f9f9;
      }
      th {
        padding: 10px 8px;
        text-align: left;
        background-color: #4CAF50;
        color: white;
        font-weight: bold;
        border-bottom: 2px solid #45a049;
      }
      tr:nth-child(even) {
        background-color: #f9f9f9;
      }
      .loading {
        display: none;
        text-align: center;
        color: #999;
        padding: 20px;
      }
    </style>
    <div class="container">
      <h2>Volunteer & Case Lookup</h2>
      
      <div class="tabs">
        <button class="tab-button active" onclick="switchTab('volunteer')">Volunteer Search</button>
        <button class="tab-button" onclick="switchTab('case')">Case Search</button>
      </div>

      <div id="volunteer" class="tab-content active">
        <h3>Search Volunteer by Code</h3>
        <div class="form-group">
          <label for="volunteerCode">Enter Volunteer Code:</label>
          <input type="text" id="volunteerCode" placeholder="e.g., R002" />
        </div>
        <button onclick="searchVolunteer()">Search Volunteer</button>
        <div class="loading" id="volunteerLoading">Searching...</div>
        <div class="result" id="volunteerResult"></div>
      </div>

      <div id="case" class="tab-content">
        <h3>Search by Case & Volunteer</h3>
        <div class="form-group">
          <label for="caseDropdown">Select Case:</label>
          <select id="caseDropdown" onchange="loadCaseData()">
            <option value="">Loading cases...</option>
          </select>
        </div>
        <div class="loading" id="caseLoading">Loading...</div>
        <div class="result" id="caseResult"></div>
      </div>
    </div>
    <script>
      function switchTab(tabName) {
        // Hide all tabs
        document.querySelectorAll('.tab-content').forEach(tab => {
          tab.classList.remove('active');
        });
        document.querySelectorAll('.tab-button').forEach(btn => {
          btn.classList.remove('active');
        });
        
        // Show selected tab
        document.getElementById(tabName).classList.add('active');
        event.target.classList.add('active');
        
        // Load cases if case tab is opened
        if (tabName === 'case') {
          loadCasesDropdown();
        }
      }
      
      function searchVolunteer() {
        const code = document.getElementById('volunteerCode').value.trim();
        const resultDiv = document.getElementById('volunteerResult');
        const loading = document.getElementById('volunteerLoading');
        
        if (!code) {
          resultDiv.innerHTML = '<h3>Error</h3><p>Please enter a volunteer code number.</p>';
          resultDiv.classList.add('error');
          resultDiv.style.display = 'block';
          return;
        }
        
        loading.style.display = 'block';
        resultDiv.style.display = 'none';
        
        google.script.run
          .withSuccessHandler(function(result) {
            loading.style.display = 'none';
            resultDiv.style.display = 'block';
            
            if (result.success) {
              resultDiv.classList.remove('error');
              resultDiv.innerHTML = '<h3>Volunteer Found</h3><div class="result-content">' + result.data + '</div>';
            } else {
              resultDiv.classList.add('error');
              resultDiv.innerHTML = '<h3>Not Found</h3><p>No volunteer found with code: <strong>' + code + '</strong></p>';
            }
          })
          .withFailureHandler(function(error) {
            loading.style.display = 'none';
            resultDiv.style.display = 'block';
            resultDiv.classList.add('error');
            resultDiv.innerHTML = '<h3>Error</h3><p>' + error + '</p>';
          })
          .searchVolunteerByCode(code);
      }
      
      function loadCasesDropdown() {
        const dropdown = document.getElementById('caseDropdown');
        const loading = document.getElementById('caseLoading');
        
        loading.style.display = 'block';
        dropdown.style.display = 'none';
        
        google.script.run
          .withSuccessHandler(function(cases) {
            loading.style.display = 'none';
            dropdown.style.display = 'block';
            
            dropdown.innerHTML = '<option value="">Select a case...</option>';
            if (cases && cases.length > 0) {
              cases.forEach(caseItem => {
                const option = document.createElement('option');
                option.value = caseItem.id;
                option.textContent = caseItem.label;
                dropdown.appendChild(option);
              });
            }
          })
          .withFailureHandler(function(error) {
            loading.style.display = 'none';
            dropdown.style.display = 'block';
            dropdown.innerHTML = '<option value="">Error loading cases</option>';
          })
          .getCasesList();
      }
      
      function loadCaseData() {
        const caseId = document.getElementById('caseDropdown').value;
        const resultDiv = document.getElementById('caseResult');
        const loading = document.getElementById('caseLoading');
        
        if (!caseId) {
          resultDiv.style.display = 'none';
          return;
        }
        
        loading.style.display = 'block';
        resultDiv.style.display = 'none';
        
        google.script.run
          .withSuccessHandler(function(result) {
            loading.style.display = 'none';
            resultDiv.style.display = 'block';
            
            if (result.success) {
              resultDiv.classList.remove('error');
              
              let html = '';
              
              // Display case biodata
              if (result.caseBiodata) {
                html += '<h3>Case Biodata</h3>';
                html += '<table style="margin-bottom: 20px;">';
                html += '<tr><td><strong>Gender:</strong></td><td>' + (result.caseBiodata.gender || 'N/A') + '</td></tr>';
                html += '<tr><td><strong>Date of First Contact:</strong></td><td>' + (result.caseBiodata.dateOfFirstContact || 'N/A') + '</td></tr>';
                html += '<tr><td><strong>Language 1:</strong></td><td>' + (result.caseBiodata.language1 || 'N/A') + '</td></tr>';
                html += '<tr><td><strong>Patient Address:</strong></td><td>' + (result.caseBiodata.patientAddress || 'N/A') + '</td></tr>';
                html += '</table>';
              }
              
              // Display top 5 closest volunteers
              const volunteers = result.closestVolunteers || [];
              const codes = result.closestCodes || [];
              
              html += '<h3>Top 5 Closest Volunteers</h3>';
              if (!volunteers.length && !codes.length) {
                html += '<p>No volunteers with valid locations found.</p>';
                if (result.debug) {
                  html += '<p style="font-size: 12px; color: #666;">Debug: Checked ' + result.debug.volunteersChecked + 
                          ' volunteers, ' + result.debug.volunteersWithLocation + ' with location, ' + 
                          result.debug.volunteersWithDistance + ' with distance. Area column index: ' + result.debug.areaColIdx + 
                          ', Header row: ' + result.debug.headerRowIdx + ', Total columns: ' + result.debug.totalHeaders;
                  if (result.debug.apiErrors > 0) {
                    html += ', API errors: ' + result.debug.apiErrors;
                    if (result.debug.firstError) {
                      html += ' (First: ' + result.debug.firstError + ')';
                    }
                    if (result.debug.apiErrorDetails) {
                      html += '<br/>API Error: ' + result.debug.apiErrorDetails;
                    }
                  }
                  html += '</p>';
                }
              } else if (volunteers.length > 0) {
                // Display volunteers with details
                html += '<table>';
                html += '<tr><th>Code</th><th>Distance (km)</th><th>Address</th></tr>';
                volunteers.forEach(function(vol) {
                  html += '<tr>';
                  html += '<td><strong>' + vol.code + '</strong></td>';
                  html += '<td>' + vol.distanceKm + '</td>';
                  html += '<td>' + (vol.address || 'N/A') + '</td>';
                  html += '</tr>';
                });
                html += '</table>';
              } else {
                // Fallback to just codes if volunteers array not available
                html += '<p>';
                html += codes.map(function(c) { return '<strong>' + c + '</strong>'; }).join(', ');
                html += '</p>';
              }
              
              resultDiv.innerHTML = html;
            } else {
              resultDiv.classList.add('error');
              resultDiv.innerHTML = '<h3>Error</h3><p>Could not load case details.</p>';
            }
          })
          .withFailureHandler(function(error) {
            loading.style.display = 'none';
            resultDiv.style.display = 'block';
            resultDiv.classList.add('error');
            resultDiv.innerHTML = '<h3>Error</h3><p>' + error + '</p>';
          })
          .getClosestVolunteersForCase(caseId);
      }
      
      // Allow Enter key to trigger search
      document.getElementById('volunteerCode').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
          searchVolunteer();
        }
      });
    </script>
  `;
  
  return HtmlService.createHtmlOutput(html);
}

/**
 * Searches for a volunteer by code number in column B
 */
function searchVolunteerByCode(code) {
  try {
    const spreadsheet = SpreadsheetApp.openByUrl(SHEET_URL);
    const sheet = spreadsheet.getSheetByName(VOLUNTEER_SHEET_NAME);
    
    if (!sheet) {
      throw new Error('Volunteer sheet not found');
    }
    
    const data = sheet.getDataRange().getValues();
    
    // Column B (index 1) contains the code number
    for (let i = 1; i < data.length; i++) {
      if (data[i][1] && data[i][1].toString().trim() === code.trim()) {
        const rowData = data[i];
        const headers = data[0];
        
        let html = '<table>';
        for (let j = 0; j < Math.min(rowData.length, 15); j++) {
          if (rowData[j] !== null && rowData[j] !== '') {
            const headerName = headers[j] ? headers[j].toString() : `Column ${j + 1}`;
            html += `<tr><td>${headerName}</td><td>${rowData[j]}</td></tr>`;
          }
        }
        html += '</table>';
        
        return { success: true, data: html };
      }
    }
    
    return { success: false, data: null };
  } catch (error) {
    throw new Error('Error searching volunteer: ' + error.toString());
  }
}

/**
 * Gets list of all cases for dropdown
 */
function getCasesList() {
  try {
    const spreadsheet = SpreadsheetApp.openByUrl(CASE_SHEET_URL);
    // Use the explicit sheet name instead of the active sheet to avoid
    // relying on whichever tab happens to be active in the spreadsheet.
    const sheet = spreadsheet.getSheetByName(CASE_SHEET_NAME);
    
    if (!sheet) {
      throw new Error('Case sheet not found: ' + CASE_SHEET_NAME);
    }
    
    const data = sheet.getDataRange().getValues();
    const cases = [];
    
    // Column A (index 0) has SN, Column B (index 1) has Code
    for (let i = 1; i < data.length; i++) {
      const sn = data[i][0];
      const codeCell = data[i][1];
      
      if (sn && codeCell) {
        cases.push({
          id: i.toString(), // Use row index as ID
          label: `Case ${sn}: ${codeCell}`
        });
      }
    }
    
    return cases;
  } catch (error) {
    throw new Error('Error getting cases: ' + error.toString());
  }
}

/**
 * Gets case details and associated volunteer data
 */
function getCaseAndVolunteerData(caseRowId) {
  try {
    const rowIndex = parseInt(caseRowId);
    const caseSpreadsheet = SpreadsheetApp.openByUrl(CASE_SHEET_URL);
    const volunteerSpreadsheet = SpreadsheetApp.openByUrl(SHEET_URL);
    
    // Get case data
    // Use the named sheet instead of the active sheet so that the web app
    // does not depend on which tab is currently active.
    const caseSheet = caseSpreadsheet.getSheetByName(CASE_SHEET_NAME);
    if (!caseSheet) {
      throw new Error('Case sheet not found: ' + CASE_SHEET_NAME);
    }
    
    const caseData = caseSheet.getDataRange().getValues();
    const caseRow = caseData[rowIndex];
    const caseHeaders = caseData[0];
    
    if (!caseRow || !caseRow[0]) {
      return { success: false };
    }
    
    // Get volunteer code from case sheet (look for volunteer codes in columns)
    let volunteerCode = null;
    
    // Search for volunteer codes (like R002) in the case row
    // Based on the CSV, volunteer codes appear to be around column H onwards
    for (let j = 7; j < Math.min(caseRow.length, 50); j++) {
      const cellValue = caseRow[j] ? caseRow[j].toString().trim() : '';
      if (cellValue && cellValue.match(/^[A-Z]\d{3}$/)) {
        volunteerCode = cellValue;
        break;
      }
    }
    
    // Build case HTML
    let html = '<h3>Case Details</h3>';
    html += '<table>';
    for (let j = 0; j < Math.min(caseRow.length, 15); j++) {
      if (caseRow[j] !== null && caseRow[j] !== '') {
        const headerName = caseHeaders[j] ? caseHeaders[j].toString() : `Column ${j + 1}`;
        html += `<tr><td>${headerName}</td><td>${caseRow[j]}</td></tr>`;
      }
    }
    html += '</table>';
    
    // Get associated volunteer data
    if (volunteerCode) {
      const volunteerSheet = volunteerSpreadsheet.getSheetByName(VOLUNTEER_SHEET_NAME);
      if (volunteerSheet) {
        const volunteerData = volunteerSheet.getDataRange().getValues();
        
        for (let i = 1; i < volunteerData.length; i++) {
          if (volunteerData[i][1] && volunteerData[i][1].toString().trim() === volunteerCode) {
            html += '<h3>Associated Volunteer</h3>';
            html += '<table>';
            
            const volunteerHeaders = volunteerData[0];
            for (let j = 0; j < Math.min(volunteerData[i].length, 15); j++) {
              if (volunteerData[i][j] !== null && volunteerData[i][j] !== '') {
                const headerName = volunteerHeaders[j] ? volunteerHeaders[j].toString() : `Column ${j + 1}`;
                html += `<tr><td>${headerName}</td><td>${volunteerData[i][j]}</td></tr>`;
              }
            }
            html += '</table>';
            break;
          }
        }
      }
    }
    
    return { success: true, data: html };
  } catch (error) {
    throw new Error('Error getting case data: ' + error.toString());
  }
}

/**
 * Returns the 5 closest volunteers to a given case using driving distance.
 *
 * Case location is built from: Patient Postal Code -> Postal Code -> Patient Address -> Address.
 * Volunteer location is built from: Area ("Which area of Singapore do you live?") -> Residing Region.
 *
 */
function getClosestVolunteersForCase(caseRowId, k = 5) {
  const rowIndex = parseInt(caseRowId, 10);
  if (isNaN(rowIndex) || rowIndex < 1) {
    throw new Error("Invalid caseRowId");
  }

  // Load case row
  const caseSpreadsheet = SpreadsheetApp.openByUrl(CASE_SHEET_URL);
  const caseSheet = caseSpreadsheet.getSheetByName(CASE_SHEET_NAME);
  if (!caseSheet) {
    throw new Error("Case sheet not found: " + CASE_SHEET_NAME);
  }
  const caseData = caseSheet.getDataRange().getValues();
  const caseHeaders = caseData[0];
  const caseRow = caseData[rowIndex];
  if (!caseRow) {
    throw new Error("Case row not found for id: " + caseRowId);
  }

  // Case location: use Patient Address only, as requested
  const patientAddr = getCellByHeader_(caseHeaders, caseRow, "Patient Address");
  if (!patientAddr) {
    throw new Error("Case location not found (Patient Address is empty).");
  }
  const caseLocation = patientAddr + ", Singapore";
  
  // Extract case biodata
  const caseGender = getCellByHeader_(caseHeaders, caseRow, "Gender");
  const dateOfFirstContact = getCellByHeader_(caseHeaders, caseRow, "Date of first contact");
  const language1 = getCellByHeader_(caseHeaders, caseRow, "Language 1");
  const caseBiodata = {
    gender: caseGender || "N/A",
    dateOfFirstContact: dateOfFirstContact || "N/A",
    language1: language1 || "N/A",
    patientAddress: patientAddr || "N/A"
  };

  // Load volunteers
  const volunteerSpreadsheet = SpreadsheetApp.openByUrl(SHEET_URL);
  const volunteerSheet = volunteerSpreadsheet.getSheetByName(VOLUNTEER_SHEET_NAME);
  if (!volunteerSheet) {
    throw new Error("Volunteer sheet not found: " + VOLUNTEER_SHEET_NAME);
  }
  const volData = volunteerSheet.getDataRange().getValues();
  
  // Skip empty header rows - find the first row with "Code Number" or "SN"
  let headerRowIdx = 0;
  for (let r = 0; r < Math.min(5, volData.length); r++) {
    const row = volData[r];
    for (let c = 0; c < row.length; c++) {
      const cell = row[c] ? row[c].toString() : "";
      if (cell.includes("Code Number") || cell === "SN") {
        headerRowIdx = r;
        break;
      }
    }
    if (headerRowIdx > 0) break;
  }
  
  const volHeaders = volData[headerRowIdx];

  // Find the area column index - try multiple variations
  let areaColIdx = -1;
  
  // First, try column index 19 directly (based on CSV structure: SN=0, Code=1, ..., Area=19)
  if (volHeaders.length > 19) {
    const header19 = volHeaders[19] ? volHeaders[19].toString() : "";
    const normalized19 = header19.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
    if (normalized19.includes("area") || normalized19.includes("区") || normalized19.includes("10.")) {
      areaColIdx = 19;
    }
  }
  
  // If not found, search all headers
  if (areaColIdx === -1) {
    for (let h = 0; h < volHeaders.length; h++) {
      const header = volHeaders[h] ? volHeaders[h].toString() : "";
      const normalizedHeader = header.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
      if (normalizedHeader.includes("Which area of Singapore do you live") || 
          normalizedHeader.includes("你住在哪一区") ||
          normalizedHeader.includes("10. Which area")) {
        areaColIdx = h;
        break;
      }
    }
  }
  
  // Last resort: try columns 18-21 (around where it should be)
  if (areaColIdx === -1) {
    for (let h = 18; h <= 21 && h < volHeaders.length; h++) {
      const header = volHeaders[h] ? volHeaders[h].toString() : "";
      const normalized = header.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
      if (normalized.includes("area") || normalized.includes("区") || normalized.includes("10.")) {
        areaColIdx = h;
        break;
      }
    }
  }

  const candidates = [];
  let volunteersChecked = 0;
  let volunteersWithLocation = 0;
  let volunteersWithDistance = 0;
  let apiErrors = 0;
  let firstError = null;
  let apiErrorDetails = null;

  // Start from after the header row
  for (let i = headerRowIdx + 1; i < volData.length; i++) {
    const volRow = volData[i];
    volunteersChecked++;

    // Get volunteer code - try column index 1 directly (Code Number is usually column 1)
    let volunteerCode = "";
    if (volRow.length > 1 && volRow[1]) {
      volunteerCode = volRow[1].toString().trim();
    }
    if (!volunteerCode) {
      // Fallback to header lookup
      volunteerCode = getCellByHeader_(volHeaders, volRow, "Code Number");
    }
    if (!volunteerCode) continue;

    // Get area location
    let volLocation = null;
    if (areaColIdx >= 0 && areaColIdx < volRow.length && volRow[areaColIdx]) {
      const area = volRow[areaColIdx].toString().trim();
      if (area && area !== "" && area !== "nan" && area !== "null") {
        volLocation = area + ", Singapore";
        volunteersWithLocation++;
      }
    }

    if (!volLocation) continue;

    // Get distance from Google Maps API
    const distResult = distanceKmGoogle_(caseLocation, volLocation);
    
    // Check if result is an error object
    if (distResult === null || (typeof distResult === 'object' && distResult.error)) {
      apiErrors++;
      if (!firstError) {
        firstError = caseLocation + " -> " + volLocation;
        if (typeof distResult === 'object' && distResult.error) {
          apiErrorDetails = distResult.error;
        } else {
          apiErrorDetails = "API returned null";
        }
      }
      continue;
    }

    // distResult should be a number at this point
    const dist = typeof distResult === 'number' ? distResult : null;
    if (dist == null || isNaN(dist)) {
      apiErrors++;
      if (!firstError) {
        firstError = caseLocation + " -> " + volLocation;
        apiErrorDetails = "Invalid distance result";
      }
      continue;
    }

    volunteersWithDistance++;
    candidates.push({
      code: volunteerCode,
      distanceKm: dist,
      location: volLocation // Store the location string for display
    });
  }

  candidates.sort((a, b) => a.distanceKm - b.distanceKm);
  
  // Get top k volunteers with their details
  const topVolunteers = candidates.slice(0, k);
  
  return {
    success: true,
    caseLocation: caseLocation,
    caseBiodata: caseBiodata,
    closestVolunteers: topVolunteers.map((v) => ({
      code: v.code,
      distanceKm: v.distanceKm.toFixed(2),
      address: v.location
    })),
    closestCodes: topVolunteers.map((x) => x.code), // Keep for backwards compatibility
    debug: {
      volunteersChecked: volunteersChecked,
      volunteersWithLocation: volunteersWithLocation,
      volunteersWithDistance: volunteersWithDistance,
      areaColIdx: areaColIdx,
      headerRowIdx: headerRowIdx,
      totalHeaders: volHeaders.length,
      apiErrors: apiErrors,
      firstError: firstError,
      apiErrorDetails: apiErrorDetails
    }
  };
}

function distanceKmGoogle_(origin, destination) {
  const apiKey = PropertiesService.getScriptProperties()
    .getProperty("GOOGLE_MAPS_API_KEY");
  if (!apiKey) {
    Logger.log("ERROR: GOOGLE_MAPS_API_KEY not set in Script Properties");
    return { error: "API key not set in Script Properties" };
  }

  const base = "https://maps.googleapis.com/maps/api/distancematrix/json";
  const params = [
    "units=metric",
    "mode=driving",
    "origins=" + encodeURIComponent(origin),
    "destinations=" + encodeURIComponent(destination),
    "key=" + encodeURIComponent(apiKey),
  ].join("&");

  try {
    const resp = UrlFetchApp.fetch(base + "?" + params, {
      muteHttpExceptions: true,
    });
    const responseCode = resp.getResponseCode();
    const responseText = resp.getContentText();
    
    if (responseCode !== 200) {
      const errorMsg = "HTTP " + responseCode + ": " + responseText.substring(0, 100);
      Logger.log("ERROR: Google API returned code " + responseCode + ": " + responseText.substring(0, 200));
      return { error: errorMsg };
    }
    
    const data = JSON.parse(responseText);
    
    // Check for API errors
    if (data.status && data.status !== "OK") {
      const errorMsg = data.status + ": " + (data.error_message || "Unknown error");
      Logger.log("ERROR: Google API status: " + data.status + " - " + (data.error_message || ""));
      Logger.log("Origin: " + origin + ", Destination: " + destination);
      return { error: errorMsg };
    }
    
    const row0 = data.rows && data.rows[0];
    const el0 = row0 && row0.elements && row0.elements[0];
    if (!el0) {
      const errorMsg = "No element in response";
      Logger.log("ERROR: " + errorMsg + ". Rows: " + (data.rows ? data.rows.length : 0));
      return { error: errorMsg };
    }
    if (el0.status !== "OK") {
      const errorMsg = "Element status: " + el0.status;
      Logger.log("ERROR: Distance Matrix element status: " + el0.status + " for " + origin + " -> " + destination);
      return { error: errorMsg };
    }
    return el0.distance.value / 1000.0;
  } catch (e) {
    const errorMsg = "Exception: " + e.toString();
    Logger.log("ERROR in distanceKmGoogle_: " + e.toString() + " for " + origin + " -> " + destination);
    return { error: errorMsg };
  }
}

function buildCaseLocation_(headers, row) {
  // No longer used, kept only for backwards compatibility if referenced elsewhere.
  const patientAddr = getCellByHeader_(headers, row, "Patient Address");
  if (patientAddr) return `${patientAddr}, Singapore`;
  return null;
}

function buildVolunteerLocation_(headers, row) {
  const areaHeader =
    "10. Which area of Singapore do you live? e.g. Yishun, Marine Parade, Bukit Merah etc. \n" +
    "你住在哪一区？例如：义顺、红山、盛港等";
  const area = getCellByHeader_(headers, row, areaHeader);

  // Per request: ONLY use the "Which area..." column to locate volunteers.
  if (area) return `${area}, Singapore`;
  return null;
}

function getCellByHeader_(headers, row, headerName) {
  const idx = headers.indexOf(headerName);
  if (idx === -1) return "";
  const v = row[idx];
  if (v === null || v === undefined) return "";
  const s = v.toString().trim();
  if (!s || s === "nan") return "";
  return s;
}

/**
 * Test function to verify Google Maps API key is working
 * Run this from Apps Script editor to check if API key is configured correctly
 */
function testGoogleMapsAPI() {
  const apiKey = PropertiesService.getScriptProperties()
    .getProperty("GOOGLE_MAPS_API_KEY");
  
  if (!apiKey) {
    Logger.log("ERROR: GOOGLE_MAPS_API_KEY not set in Script Properties");
    return "ERROR: API key not set. Go to Project Settings -> Script Properties and add GOOGLE_MAPS_API_KEY";
  }
  
  Logger.log("API Key found (length: " + apiKey.length + ", starts with: " + apiKey.substring(0, 10) + "...)");
  
  // Test with a simple distance calculation
  const origin = "Yishun, Singapore";
  const destination = "Marina Bay, Singapore";
  
  const distResult = distanceKmGoogle_(origin, destination);
  
  if (distResult === null || (typeof distResult === 'object' && distResult.error)) {
    const errorMsg = typeof distResult === 'object' && distResult.error ? distResult.error : "Unknown error";
    Logger.log("ERROR: Distance calculation failed: " + errorMsg);
    return "ERROR: Distance calculation failed: " + errorMsg + "\n\nCheck View -> Logs in Apps Script editor for more details.";
  }
  
  const dist = typeof distResult === 'number' ? distResult : null;
  if (dist == null) {
    Logger.log("ERROR: Invalid distance result");
    return "ERROR: Invalid distance result";
  }
  
  Logger.log("SUCCESS: Distance from " + origin + " to " + destination + " = " + dist + " km");
  return "SUCCESS: API key is working! Distance from " + origin + " to " + destination + " = " + dist.toFixed(2) + " km";
}
