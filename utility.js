
// ============================================================================
// UTILITY CLASSES
// ============================================================================

/**
 * Utility class for Google Sheets operations
 */
class SheetHelper {
  /**
   * Open a spreadsheet by URL
   */
  static openSpreadsheet(url) {
    try {
      return SpreadsheetApp.openByUrl(url);
    } catch (error) {
      throw new Error(`Failed to open spreadsheet: ${error.toString()}`);
    }
  }

  /**
   * Get a sheet by name from a spreadsheet
   */
  static getSheet(spreadsheet, sheetName) {
    const sheet = spreadsheet.getSheetByName(sheetName);
    if (!sheet) {
      throw new Error(`Sheet not found: ${sheetName}`);
    }
    return sheet;
  }

  /**
   * Get all data from a sheet
   */
  static getAllData(sheet) {
    return sheet.getDataRange().getValues();
  }

  /**
   * Find header row index (skips empty rows)
   */
  static findHeaderRowIndex(data, identifierColumns = ["Code Number", "SN"]) {
    for (let r = 0; r < Math.min(5, data.length); r++) {
      const row = data[r];
      for (let c = 0; c < row.length; c++) {
        const cell = row[c] ? row[c].toString() : "";
        if (identifierColumns.some(id => cell.includes(id))) {
          return r;
        }
      }
    }
    return 0;
  }

  /**
   * Get cell value by header name
   */
  static getCellByHeader(headers, row, headerName) {
    const idx = headers.indexOf(headerName);
    if (idx === -1) return "";
    const v = row[idx];
    if (v === null || v === undefined) return "";
    const s = v.toString().trim();
    if (!s || s === "nan" || s === "null") return "";
    return s;
  }

  /**
   * Find column index by header variations
   */
  static findColumnIndex(headers, searchTerms) {
    for (let h = 0; h < headers.length; h++) {
      const header = headers[h] ? headers[h].toString() : "";
      const normalizedHeader = header.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
      
      if (searchTerms.some(term => normalizedHeader.includes(term))) {
        return h;
      }
    }
    return -1;
  }
}

/**
 * Utility class for HTML generation
 */
class HtmlBuilder {
  /**
   * Build HTML table from row data
   */
  static buildTableFromRow(headers, row, maxColumns = 15) {
    let html = '<table>';
    for (let j = 0; j < Math.min(row.length, maxColumns); j++) {
      if (row[j] !== null && row[j] !== '') {
        const headerName = headers[j] ? headers[j].toString() : `Column ${j + 1}`;
        html += `<tr><td>${headerName}</td><td>${row[j]}</td></tr>`;
      }
    }
    html += '</table>';
    return html;
  }

  /**
   * Build HTML table for volunteers list
   */
  static buildVolunteersTable(volunteers) {
    if (!volunteers || volunteers.length === 0) {
      return '<p>No volunteers with valid locations found.</p>';
    }

    let html = '<table>';
    html += '<tr><th>Code</th><th>Distance (km)</th><th>Address</th></tr>';
    volunteers.forEach(vol => {
      html += '<tr>';
      html += `<td><strong>${vol.code}</strong></td>`;
      html += `<td>${vol.distanceKm}</td>`;
      html += `<td>${vol.address || 'N/A'}</td>`;
      html += '</tr>';
    });
    html += '</table>';
    return html;
  }

  /**
   * Build case biodata table
   */
  static buildCaseBiodataTable(biodata) {
    let html = '<h3>Case Biodata</h3>';
    html += '<table style="margin-bottom: 20px;">';
    html += `<tr><td><strong>Gender:</strong></td><td>${biodata.gender || 'N/A'}</td></tr>`;
    html += `<tr><td><strong>Date of First Contact:</strong></td><td>${biodata.dateOfFirstContact || 'N/A'}</td></tr>`;
    html += `<tr><td><strong>Language 1:</strong></td><td>${biodata.language1 || 'N/A'}</td></tr>`;
    html += `<tr><td><strong>Patient Address:</strong></td><td>${biodata.patientAddress || 'N/A'}</td></tr>`;
    html += '</table>';
    return html;
  }
}