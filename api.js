// ============================================================================
// APPLICATION SERVICES (PUBLIC API)
// ============================================================================

/**
 * Main application service
 */
class VolunteerLookupService {
  /**
   * Search for a volunteer by code
   */
  static searchVolunteerByCode(code) {
    try {
      const repository = new VolunteerRepository();
      const volunteer = repository.findByCode(code);
      
      if (!volunteer) {
        return { success: false, data: null };
      }
      
      const html = HtmlBuilder.buildTableFromRow(volunteer.headers, volunteer.row, 15);
      return { success: true, data: html };
    } catch (error) {
      throw new Error(`Error searching volunteer: ${error.toString()}`);
    }
  }

  /**
   * Get list of all cases
   */
  static getCasesList() {
    try {
      const repository = new CaseRepository();
      return repository.getAllCases();
    } catch (error) {
      throw new Error(`Error getting cases: ${error.toString()}`);
    }
  }

  /**
   * Get closest volunteers for a case
   */
  static getClosestVolunteersForCase(caseRowId, k = 5) {
    try {
      const rowIndex = parseInt(caseRowId, 10);
      if (isNaN(rowIndex) || rowIndex < 1) {
        throw new Error("Invalid caseRowId");
      }

      // Load case
      const caseRepository = new CaseRepository();
      const caseObj = caseRepository.findByRowIndex(rowIndex);
      
      if (!caseObj) {
        throw new Error(`Case row not found for id: ${caseRowId}`);
      }

      // Load volunteers
      const volunteerRepository = new VolunteerRepository();
      const volunteers = volunteerRepository.getAll();

      // Find closest volunteers
      const matchingService = new VolunteerMatchingService();
      const result = matchingService.findClosestVolunteers(caseObj, volunteers, k);

      // Build response
      const caseBiodata = caseObj.getBiodata();
      const caseLocation = caseObj.getLocation();

      return {
        success: true,
        caseLocation: caseLocation,
        caseBiodata: caseBiodata,
        closestVolunteers: result.volunteers.map(v => ({
          code: v.code,
          distanceKm: v.distanceKm.toFixed(2),
          address: v.location
        })),
        closestCodes: result.volunteers.map(v => v.code),
        debug: result.debug
      };
    } catch (error) {
      throw new Error(`Error finding closest volunteers: ${error.toString()}`);
    }
  }

  /**
   * Test Google Maps API connection
   */
  static testGoogleMapsAPI() {
    const distanceService = new DistanceService();
    const result = distanceService.testConnection();
    return result.message;
  }
}

// ============================================================================
// PUBLIC API FUNCTIONS (Called from frontend)
// ============================================================================

function searchVolunteerByCode(code) {
  return VolunteerLookupService.searchVolunteerByCode(code);
}

function getCasesList() {
  return VolunteerLookupService.getCasesList();
}

function getClosestVolunteersForCase(caseRowId, k = 5) {
  return VolunteerLookupService.getClosestVolunteersForCase(caseRowId, k);
}

function testGoogleMapsAPI() {
  return VolunteerLookupService.testGoogleMapsAPI();
}

// Legacy function for backwards compatibility
function getCaseAndVolunteerData(caseRowId) {
  // This function is no longer used but kept for compatibility
  throw new Error("This function is deprecated. Use getClosestVolunteersForCase instead.");
}