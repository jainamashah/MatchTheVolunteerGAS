
// ============================================================================
// SERVICE CLASSES
// ============================================================================

/**
 * Service for Google Maps Distance Matrix API
 */
class DistanceService {
  constructor() {
    this.apiKey = PropertiesService.getScriptProperties()
      .getProperty(CONFIG.GOOGLE_MAPS_API_KEY_PROPERTY);
    
    if (!this.apiKey) {
      Logger.log("ERROR: GOOGLE_MAPS_API_KEY not set in Script Properties");
    }
  }

  /**
   * Calculate distance between two locations using Google Maps API
   */
  calculateDistance(origin, destination) {
    if (!this.apiKey) {
      return { error: "API key not set in Script Properties" };
    }

    const base = "https://maps.googleapis.com/maps/api/distancematrix/json";
    const params = [
      "units=metric",
      "mode=driving",
      "origins=" + encodeURIComponent(origin),
      "destinations=" + encodeURIComponent(destination),
      "key=" + encodeURIComponent(this.apiKey),
    ].join("&");

    try {
      const resp = UrlFetchApp.fetch(base + "?" + params, {
        muteHttpExceptions: true,
      });
      const responseCode = resp.getResponseCode();
      const responseText = resp.getContentText();
      
      if (responseCode !== 200) {
        const errorMsg = `HTTP ${responseCode}: ${responseText.substring(0, 100)}`;
        Logger.log(`ERROR: Google API returned code ${responseCode}: ${responseText.substring(0, 200)}`);
        return { error: errorMsg };
      }
      
      const data = JSON.parse(responseText);
      
      // Check for API errors
      if (data.status && data.status !== "OK") {
        const errorMsg = `${data.status}: ${data.error_message || "Unknown error"}`;
        Logger.log(`ERROR: Google API status: ${data.status} - ${data.error_message || ""}`);
        Logger.log(`Origin: ${origin}, Destination: ${destination}`);
        return { error: errorMsg };
      }
      
      const row0 = data.rows && data.rows[0];
      const el0 = row0 && row0.elements && row0.elements[0];
      if (!el0) {
        const errorMsg = "No element in response";
        Logger.log(`ERROR: ${errorMsg}. Rows: ${data.rows ? data.rows.length : 0}`);
        return { error: errorMsg };
      }
      if (el0.status !== "OK") {
        const errorMsg = `Element status: ${el0.status}`;
        Logger.log(`ERROR: Distance Matrix element status: ${el0.status} for ${origin} -> ${destination}`);
        return { error: errorMsg };
      }
      return el0.distance.value / 1000.0;
    } catch (e) {
      const errorMsg = `Exception: ${e.toString()}`;
      Logger.log(`ERROR in calculateDistance: ${e.toString()} for ${origin} -> ${destination}`);
      return { error: errorMsg };
    }
  }

  /**
   * Test API connection
   */
  testConnection() {
    if (!this.apiKey) {
      return {
        success: false,
        message: "ERROR: API key not set. Go to Project Settings -> Script Properties and add GOOGLE_MAPS_API_KEY"
      };
    }
    
    Logger.log(`API Key found (length: ${this.apiKey.length}, starts with: ${this.apiKey.substring(0, 10)}...)`);
    
    const origin = "Yishun, Singapore";
    const destination = "Marina Bay, Singapore";
    
    const distResult = this.calculateDistance(origin, destination);
    
    if (distResult === null || (typeof distResult === 'object' && distResult.error)) {
      const errorMsg = typeof distResult === 'object' && distResult.error ? distResult.error : "Unknown error";
      Logger.log(`ERROR: Distance calculation failed: ${errorMsg}`);
      return {
        success: false,
        message: `ERROR: Distance calculation failed: ${errorMsg}\n\nCheck View -> Logs in Apps Script editor for more details.`
      };
    }
    
    const dist = typeof distResult === 'number' ? distResult : null;
    if (dist == null) {
      Logger.log("ERROR: Invalid distance result");
      return {
        success: false,
        message: "ERROR: Invalid distance result"
      };
    }
    
    Logger.log(`SUCCESS: Distance from ${origin} to ${destination} = ${dist} km`);
    return {
      success: true,
      message: `SUCCESS: API key is working! Distance from ${origin} to ${destination} = ${dist.toFixed(2)} km`
    };
  }
}

/**
 * Service for volunteer matching logic
 */
class VolunteerMatchingService {
  constructor() {
    this.distanceService = new DistanceService();
  }

  /**
   * Find closest volunteers to a case
   */
  findClosestVolunteers(caseObj, volunteers, k = 5) {
    const caseLocation = caseObj.getLocation();
    const candidates = [];
    
    const debug = {
      volunteersChecked: 0,
      volunteersWithLocation: 0,
      volunteersWithDistance: 0,
      apiErrors: 0,
      firstError: null,
      apiErrorDetails: null
    };

    for (const volunteer of volunteers) {
      debug.volunteersChecked++;

      const volLocation = volunteer.getLocation();
      if (!volLocation) continue;
      
      debug.volunteersWithLocation++;

      const distResult = this.distanceService.calculateDistance(caseLocation, volLocation);
      
      // Check if result is an error object
      if (distResult === null || (typeof distResult === 'object' && distResult.error)) {
        debug.apiErrors++;
        if (!debug.firstError) {
          debug.firstError = `${caseLocation} -> ${volLocation}`;
          if (typeof distResult === 'object' && distResult.error) {
            debug.apiErrorDetails = distResult.error;
          } else {
            debug.apiErrorDetails = "API returned null";
          }
        }
        continue;
      }

      // distResult should be a number at this point
      const dist = typeof distResult === 'number' ? distResult : null;
      if (dist == null || isNaN(dist)) {
        debug.apiErrors++;
        if (!debug.firstError) {
          debug.firstError = `${caseLocation} -> ${volLocation}`;
          debug.apiErrorDetails = "Invalid distance result";
        }
        continue;
      }

      debug.volunteersWithDistance++;
      candidates.push({
        code: volunteer.code,
        distanceKm: dist,
        location: volLocation
      });
    }

    candidates.sort((a, b) => a.distanceKm - b.distanceKm);
    const topVolunteers = candidates.slice(0, k);
    
    return {
      volunteers: topVolunteers,
      debug: debug
    };
  }
}
