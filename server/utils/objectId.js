// Strict 24-hex ObjectId validation.
// Mongoose's `Types.ObjectId.isValid` accepts 12-byte strings (e.g.
// a 12-char hex string), which is inconsistent with how MongoDB stores
// ObjectIds (always 24 hex chars) and with the regex used elsewhere in
// this codebase. Use this helper for consistent validation.
export const isValidObjectId = (id) =>
  typeof id === "string" && /^[0-9a-fA-F]{24}$/.test(id);
