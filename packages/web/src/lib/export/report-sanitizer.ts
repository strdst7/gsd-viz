/**
 * Safe Unicode Snapshot Sanitizer and Injection Guard
 *
 * Requirements:
 * - EXPO-04: Prevent script breakout and XSS from raw markdown or plan data
 * - T-48-01: Neutralize </script> and dangerous HTML entities without corrupting JSON fidelity
 */

/**
 * Serializes an object to JSON and escapes dangerous characters using standard Unicode escape sequences.
 *
 * In JSON string literals:
 * - '<' -> \u003c
 * - '>' -> \u003e
 * - '&' -> \u0026
 *
 * When parsed by JSON.parse(), \u003c resolves back to '<', \u003e back to '>',
 * and \u0026 back to '&' with 100% round-trip fidelity.
 * Crucially, when embedded inside a `<script>` tag in an HTML document:
 * 1. The HTML parser does not see the raw literal characters '<', '>', or '&',
 *    completely neutralizing closing `</script>` tag breakout attempts.
 * 2. It avoids HTML entity decoding issues if interpreted as raw text or script.
 */
export function sanitizeSnapshotJson(data: unknown): string {
  const jsonString = JSON.stringify(data);
  if (!jsonString) {
    return 'null';
  }

  // Replace '<', '>', and '&' with their Unicode escape sequences
  return jsonString.replace(/[<>&]/g, (char) => {
    switch (char) {
      case '<':
        return '\\u003c';
      case '>':
        return '\\u003e';
      case '&':
        return '\\u0026';
      default:
        return char;
    }
  });
}
