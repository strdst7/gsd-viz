// Secret scrubber pattern definitions and masking utility
// Redacts credentials, tokens, private keys, and sensitive variable assignments

export const SECRET_PATTERNS: { name: string; pattern: RegExp }[] = [
  // AWS Access Key ID (AKIA...)
  {
    name: 'AWS Access Key',
    pattern: /\bAKIA[0-9A-Z]{16}\b/g,
  },
  // GitHub Personal Access Token (ghp_...)
  {
    name: 'GitHub PAT',
    pattern: /\bghp_[a-zA-Z0-9]{36}\b/g,
  },
  // Generic / OpenAI API Key (sk-...)
  {
    name: 'API Key sk-',
    pattern: /\bsk-[a-zA-Z0-9]{48}\b/g,
  },
  // Private Key Blocks (RSA, OPENSSH, EC, PGP, etc.)
  {
    name: 'Private Key Block',
    pattern: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  },
  // Bearer Tokens (Authorization: Bearer ...)
  {
    name: 'Bearer Token',
    pattern: /\bBearer\s+[a-zA-Z0-9_\-\.~+/]+=*/gi,
  },
  // Sensitive assignments in config / env / yaml / json:
  // e.g. api_key = "..." or password: '...' or token: ...
  {
    name: 'Sensitive Assignment',
    pattern: /(?<=(?:api[_-]?key|secret|password|token)\s*[:=]\s*['"])(?:[^'"]+)(?=['"])/gi,
  },
];

const REDACTED_MARKER = '[REDACTED_SECRET]';

/**
 * Sanitizes markdown or plain text by redacting known secret formats,
 * private keys, bearer tokens, and credential assignments.
 */
export function scrubSecrets(content: string): string {
  if (!content || typeof content !== 'string') {
    return content;
  }

  let scrubbed = content;

  // Mask private key blocks first to avoid sub-matching lines
  scrubbed = scrubbed.replace(
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
    REDACTED_MARKER
  );

  // Mask Bearer tokens: preserve 'Bearer ' prefix, redact token payload
  scrubbed = scrubbed.replace(
    /\b(Bearer\s+)[a-zA-Z0-9_\-\.~+/]+=*/gi,
    `$1${REDACTED_MARKER}`
  );

  // Mask AWS access keys
  scrubbed = scrubbed.replace(/\bAKIA[0-9A-Z]{16}\b/g, REDACTED_MARKER);

  // Mask GitHub PATs
  scrubbed = scrubbed.replace(/\bghp_[a-zA-Z0-9]{36}\b/g, REDACTED_MARKER);

  // Mask OpenAI / sk- keys
  scrubbed = scrubbed.replace(/\bsk-[a-zA-Z0-9]{48}\b/g, REDACTED_MARKER);

  // Mask sensitive key/secret/password/token assignments inside quotes:
  // key: "secret123" -> key: "[REDACTED_SECRET]"
  scrubbed = scrubbed.replace(
    /((?:api[_-]?key|secret(?:[_-]?key)?|password|token)\s*[:=]\s*)(['"])(?:(?!\2)[\s\S])*?\2/gi,
    `$1$2${REDACTED_MARKER}$2`
  );

  return scrubbed;
}
