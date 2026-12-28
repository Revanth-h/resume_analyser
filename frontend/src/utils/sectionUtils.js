/**
 * Normalizes any section name/key from AI suggestions, weakness items, or text headers
 * to a standard frontend section key.
 *
 * Standard frontend keys:
 * - "contact_info"
 * - "summary"
 * - "experience"
 * - "skills"
 * - "education"
 * - "projects"
 * - "certifications"
 * - "formatting"
 */
export function normalizeSectionKey(keyOrText) {
  if (!keyOrText) return "formatting";

  const str = String(keyOrText).trim().toLowerCase().replace(/[\s\-_]+/g, "_");

  // Check explicit exact key matches first
  if (str === "contact_info" || str === "contact" || str === "header") return "contact_info";
  if (str === "summary" || str === "objective" || str === "profile") return "summary";
  if (str === "experience" || str === "work_experience" || str === "employment" || str === "work_history") return "experience";
  if (str === "skills" || str === "technical_skills" || str === "technologies") return "skills";
  if (str === "education" || str === "academics" || str === "academic_background") return "education";
  if (str === "projects" || str === "personal_projects" || str === "key_projects") return "projects";
  if (str === "certifications" || str === "certificates" || str === "courses") return "certifications";
  if (str === "formatting" || str === "format" || str === "layout" || str === "overall") return "formatting";

  // Keyword-based fuzzy fallback
  if (
    str.includes("experience") ||
    str.includes("work") ||
    str.includes("employment") ||
    str.includes("job") ||
    str.includes("career") ||
    str.includes("history") ||
    str.includes("position") ||
    str.includes("role")
  ) {
    return "experience";
  }

  if (
    str.includes("skill") ||
    str.includes("tech") ||
    str.includes("competenc") ||
    str.includes("language") ||
    str.includes("framework") ||
    str.includes("tool") ||
    str.includes("expertise")
  ) {
    return "skills";
  }

  if (
    str.includes("summary") ||
    str.includes("objective") ||
    str.includes("profile") ||
    str.includes("about") ||
    str.includes("intro") ||
    str.includes("overview")
  ) {
    return "summary";
  }

  if (
    str.includes("education") ||
    str.includes("academic") ||
    str.includes("degree") ||
    str.includes("university") ||
    str.includes("college") ||
    str.includes("qualification") ||
    str.includes("gpa")
  ) {
    return "education";
  }

  if (
    str.includes("project") ||
    str.includes("repo") ||
    str.includes("portfolio") ||
    str.includes("github")
  ) {
    return "projects";
  }

  if (
    str.includes("certif") ||
    str.includes("course") ||
    str.includes("license") ||
    str.includes("award") ||
    str.includes("accomplishment") ||
    str.includes("training")
  ) {
    return "certifications";
  }

  if (
    str.includes("contact") ||
    str.includes("header") ||
    str.includes("personal") ||
    str.includes("email") ||
    str.includes("phone") ||
    str.includes("address") ||
    str.includes("linkedin")
  ) {
    return "contact_info";
  }

  if (
    str.includes("format") ||
    str.includes("layout") ||
    str.includes("overall") ||
    str.includes("style") ||
    str.includes("structure") ||
    str.includes("general")
  ) {
    return "formatting";
  }

  // Safe fallback for any completely unknown section
  return "formatting";
}

/**
 * Detects or extracts section key from a weakness item (object or string).
 */
export function detectWeaknessSection(item) {
  if (!item) return "formatting";

  if (typeof item === "object") {
    if (item.section) {
      return normalizeSectionKey(item.section);
    }
    const text = item.text || item.problem || item.weakness || item.suggestion || JSON.stringify(item);
    return normalizeSectionKey(text);
  }

  return normalizeSectionKey(item);
}
