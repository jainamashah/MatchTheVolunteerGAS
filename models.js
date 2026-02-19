// ============================================================================
// DATA MODELS
// ============================================================================

/**
 * Volunteer data model
 */
class Volunteer {
  constructor(code, row, headers) {
    this.code = code;
    this.row = row;
    this.headers = headers;
  }

  /**
   * Get location from volunteer data
   */
  getLocation() {
    const areaSearchTerms = [
      "Which area of Singapore do you live",
      "你住在哪一区",
      "10. Which area"
    ];

    // Try to find area column
    let areaColIdx = SheetHelper.findColumnIndex(this.headers, areaSearchTerms);
    
    // Fallback: try columns 18-21 (typical position)
    if (areaColIdx === -1) {
      for (let h = 18; h <= 21 && h < this.headers.length; h++) {
        const header = this.headers[h] ? this.headers[h].toString() : "";
        const normalized = header.replace(/\n/g, " ").replace(/\s+/g, " ").trim();
        if (normalized.includes("area") || normalized.includes("区") || normalized.includes("10.")) {
          areaColIdx = h;
          break;
        }
      }
    }

    if (areaColIdx >= 0 && areaColIdx < this.row.length && this.row[areaColIdx]) {
      const area = this.row[areaColIdx].toString().trim();
      if (area && area !== "" && area !== "nan" && area !== "null") {
        return `${area}, Singapore`;
      }
    }

    return null;
  }

  /**
   * Convert to plain object
   */
  toObject() {
    return {
      code: this.code,
      row: this.row,
      headers: this.headers
    };
  }
}

/**
 * Case data model
 */
class Case {
  constructor(rowIndex, row, headers) {
    this.rowIndex = rowIndex;
    this.row = row;
    this.headers = headers;
  }

  /**
   * Get case location (Patient Address)
   */
  getLocation() {
    const patientAddr = SheetHelper.getCellByHeader(this.headers, this.row, "Patient Address");
    if (!patientAddr) {
      throw new Error("Case location not found (Patient Address is empty).");
    }
    return `${patientAddr}, Singapore`;
  }

  /**
   * Get case biodata
   */
  getBiodata() {
    return {
      gender: SheetHelper.getCellByHeader(this.headers, this.row, "Gender") || "N/A",
      dateOfFirstContact: SheetHelper.getCellByHeader(this.headers, this.row, "Date of first contact") || "N/A",
      language1: SheetHelper.getCellByHeader(this.headers, this.row, "Language 1") || "N/A",
      patientAddress: SheetHelper.getCellByHeader(this.headers, this.row, "Patient Address") || "N/A"
    };
  }

  /**
   * Get serial number
   */
  getSerialNumber() {
    return this.row[0];
  }

  /**
   * Get code
   */
  getCode() {
    return this.row[1];
  }
}