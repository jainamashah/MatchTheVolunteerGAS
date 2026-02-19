// ============================================================================
// WEB APPLICATION ENTRY POINT
// ============================================================================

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
