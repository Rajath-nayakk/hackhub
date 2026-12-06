/**
 * Validator: Enforces data correctness, chronological sanity, URL validity,
 * and classifies records into 'verified', 'discovered', or invalid without fabrication.
 */

function isValidHttpUrl(string) {
  if (!string || typeof string !== "string") return false;
  try {
    const url = new URL(string);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Validates a normalized hackathon candidate
 * @param {Object} hackathon 
 * @returns {{ valid: boolean, errors: string[], tier: 'verified' | 'discovered' }}
 */
function validateHackathon(hackathon) {
  const errors = [];

  // Mandatory fields
  if (!hackathon.title || typeof hackathon.title !== "string" || hackathon.title.trim().length < 2) {
    errors.push("Missing or invalid title");
  }

  if (!hackathon.organizer || typeof hackathon.organizer !== "string" || hackathon.organizer.trim().length < 2) {
    errors.push("Missing or invalid organizer");
  }

  // URL requirement: at least one valid official link must exist
  const hasValidUrl =
    isValidHttpUrl(hackathon.website_url) ||
    isValidHttpUrl(hackathon.registration_url) ||
    isValidHttpUrl(hackathon.source_url);

  if (!hasValidUrl) {
    errors.push("No valid website, registration, or source URL provided");
  }

  // Date chronological sanity checks
  let start = null;
  let end = null;

  if (hackathon.event_start) {
    start = new Date(hackathon.event_start).getTime();
    if (Number.isNaN(start)) {
      errors.push("Invalid event_start date");
    }
  }

  if (hackathon.event_end) {
    end = new Date(hackathon.event_end).getTime();
    if (Number.isNaN(end)) {
      errors.push("Invalid event_end date");
    }
  }

  if (start !== null && end !== null && !Number.isNaN(start) && !Number.isNaN(end) && start > end) {
    errors.push("event_start is after event_end");
  }

  if (hackathon.registration_deadline) {
    const reg = new Date(hackathon.registration_deadline).getTime();
    if (Number.isNaN(reg)) {
      errors.push("Invalid registration_deadline date");
    } else if (end !== null && !Number.isNaN(end) && reg > end + 86400000) {
      // Allow small grace window for registration closing right at event conclusion
      errors.push("registration_deadline is significantly after event_end");
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors, tier: "discovered" };
  }

  // Determine verification tier
  // Must have valid registration/website link and verified source/organizer flag
  const isHighQuality =
    isValidHttpUrl(hackathon.registration_url || hackathon.website_url) &&
    (hackathon.is_verified || hackathon.source_platform === "Devfolio" || hackathon.source_platform === "Devpost");

  const tier = isHighQuality ? "verified" : "discovered";

  return {
    valid: true,
    errors: [],
    tier,
  };
}

module.exports = {
  validateHackathon,
  isValidHttpUrl,
};
