
/**
 * Repository for volunteer data access
 */
class VolunteerRepository {
  constructor() {
    this.spreadsheet = SheetHelper.openSpreadsheet(CONFIG.SHEET_URL);
    this.sheet = SheetHelper.getSheet(this.spreadsheet, CONFIG.VOLUNTEER_SHEET_NAME);
    this.data = SheetHelper.getAllData(this.sheet);
    this.headerRowIdx = SheetHelper.findHeaderRowIndex(this.data);
    this.headers = this.data[this.headerRowIdx];
  }

  /**
   * Find volunteer by code
   */
  findByCode(code) {
    const trimmedCode = code.trim();
    
    // Column B (index 1) contains the code number
    for (let i = this.headerRowIdx + 1; i < this.data.length; i++) {
      const volunteerCode = this.data[i][1] && this.data[i][1].toString().trim();
      if (volunteerCode === trimmedCode) {
        return new Volunteer(volunteerCode, this.data[i], this.headers);
      }
    }
    
    return null;
  }

  /**
   * Get all volunteers
   */
  getAll() {
    const volunteers = [];
    
    for (let i = this.headerRowIdx + 1; i < this.data.length; i++) {
      const volunteerCode = this.data[i][1] && this.data[i][1].toString().trim();
      if (volunteerCode) {
        volunteers.push(new Volunteer(volunteerCode, this.data[i], this.headers));
      }
    }
    
    return volunteers;
  }
}

/**
 * Repository for case data access
 */
class CaseRepository {
  constructor() {
    this.spreadsheet = SheetHelper.openSpreadsheet(CONFIG.CASE_SHEET_URL);
    this.sheet = SheetHelper.getSheet(this.spreadsheet, CONFIG.CASE_SHEET_NAME);
    this.data = SheetHelper.getAllData(this.sheet);
    this.headers = this.data[0];
  }

  /**
   * Find case by row index
   */
  findByRowIndex(rowIndex) {
    if (rowIndex < 1 || rowIndex >= this.data.length) {
      return null;
    }
    
    const row = this.data[rowIndex];
    if (!row || !row[0]) {
      return null;
    }
    
    return new Case(rowIndex, row, this.headers);
  }

  /**
   * Get all cases for dropdown
   */
  getAllCases() {
    const cases = [];
    
    // Column A (index 0) has SN, Column B (index 1) has Code
    for (let i = 1; i < this.data.length; i++) {
      const sn = this.data[i][0];
      const codeCell = this.data[i][1];
      
      if (sn && codeCell) {
        cases.push({
          id: i.toString(),
          label: `Case ${sn}: ${codeCell}`
        });
      }
    }
    
    return cases;
  }
}
