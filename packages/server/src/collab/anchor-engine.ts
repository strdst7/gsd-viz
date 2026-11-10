import crypto from 'node:crypto';
import type { Annotation } from '@gsd-viz/shared';
import { parseFrontmatter } from '../parser/frontmatter.js';

export interface ResolvedAnchor {
  status: 'resolved' | 're-anchored' | 'orphaned';
  tier: 1 | 2 | 3 | 4 | null;
  lineNumber: number | null;
  confidence: number;
  notice?: string;
}

export interface AnchorFingerprint {
  fingerprint: string;
  headingSlug?: string;
  lineIndex: number;
}

const MAX_SEARCH_CONTENT_LENGTH = 100_000;

/**
 * Creates a URL-friendly anchor slug from heading text.
 */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/**
 * Computes a normalized fuzzy fingerprint (32 hex characters / 16 bytes)
 * stripping leading/trailing punctuation, whitespace variations, and casing.
 */
export function computeContextFingerprint(text: string): string {
  // Normalize: lower case, remove non-alphanumeric chars except basic word chars, collapse whitespace
  const normalized = text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // If text is too short or empty, still provide a deterministic hash
  return crypto.createHash('sha256').update(normalized).digest('hex').slice(0, 32);
}

/**
 * Normalizes text for sliding window fingerprint matching.
 */
function normalizeForMatching(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Helper to generate anchor fingerprint metadata from a target text,
 * surrounding context window, and full content.
 */
export function generateAnchorFingerprint(
  targetText: string,
  contextWindow: string,
  fullMarkdown?: string
): AnchorFingerprint {
  const fingerprint = computeContextFingerprint(contextWindow || targetText);

  let headingSlug: string | undefined;
  let lineIndex = 1;

  if (fullMarkdown) {
    const lines = fullMarkdown.split(/\r?\n/);
    const targetIdx = lines.findIndex((l) => l.includes(targetText.trim()));
    if (targetIdx !== -1) {
      lineIndex = targetIdx + 1;
      // Search backwards for the nearest heading
      for (let i = targetIdx; i >= 0; i--) {
        const hMatch = lines[i].match(/^(#{1,6})\s+(.+)$/);
        if (hMatch) {
          headingSlug = slugifyHeading(hMatch[2]);
          break;
        }
      }
    }
  }

  return {
    fingerprint,
    headingSlug,
    lineIndex,
  };
}

/**
 * Resolves an annotation's target against current markdown content using a 4-tier cascade:
 * Tier 1: AST Node ID (exact match on frontmatter ID or task block) -> 1.0 confidence
 * Tier 2: Heading Slug (slugified heading anchor) -> 0.95 confidence
 * Tier 3: Context Fingerprint (normalized 32-character fuzzy hash) -> 0.8 confidence
 * Tier 4: Line Number Fallback (approximate line index with re-anchored flag) -> 0.5 confidence
 * Orphan Quarantine: If all tiers fail -> orphaned with 0.0 confidence
 */
export function resolveAnchor(
  annotation: Annotation,
  currentMarkdown: string
): ResolvedAnchor {
  if (!currentMarkdown || currentMarkdown.trim() === '') {
    return {
      status: 'orphaned',
      tier: null,
      lineNumber: null,
      confidence: 0.0,
      notice: 'Document is empty or deleted',
    };
  }

  // Bound markdown content length for search to prevent ReDoS / CPU starvation (Mitigation T-07-06)
  const boundedMarkdown =
    currentMarkdown.length > MAX_SEARCH_CONTENT_LENGTH
      ? currentMarkdown.slice(0, MAX_SEARCH_CONTENT_LENGTH)
      : currentMarkdown;

  const lines = boundedMarkdown.split(/\r?\n/);

  // --------------------------------------------------------------------------
  // Tier 1: AST Node ID (exact match on frontmatter ID or canonical task block)
  // --------------------------------------------------------------------------
  if (annotation.anchor_type === 'node' || annotation.anchor_target.startsWith('#task-') || annotation.anchor_target.startsWith('task-')) {
    const targetNodeId = annotation.anchor_target.replace(/^#/, '');

    // Check frontmatter id (e.g. id: 07-02 or phase: 07-...)
    const { data } = parseFrontmatter<Record<string, unknown>>(boundedMarkdown);
    if (data && (data.id === targetNodeId || data.phase === targetNodeId || data.plan === targetNodeId)) {
      // Find line number of frontmatter or target
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes(targetNodeId)) {
          return {
            status: 'resolved',
            tier: 1,
            lineNumber: i + 1,
            confidence: 1.0,
          };
        }
      }
      return {
        status: 'resolved',
        tier: 1,
        lineNumber: 1,
        confidence: 1.0,
      };
    }

    // Check task blocks: <task ...> or <name>...</name> or explicit id attribute
    const taskRegex = /<task\s+([^>]*?)>([\s\S]*?)<\/task>/gi;
    let match: RegExpExecArray | null;
    let taskIdx = 0;

    while ((match = taskRegex.exec(boundedMarkdown)) !== null) {
      taskIdx++;
      const attrs = match[1];
      const body = match[2];

      const idAttr = attrs.match(/id=["']([^"']+)["']/i);
      const nameMatch = body.match(/<name>([\s\S]*?)<\/name>/i);
      const taskName = nameMatch ? nameMatch[1].trim() : '';

      const isMatch =
        (idAttr && idAttr[1] === targetNodeId) ||
        targetNodeId === `task-${taskIdx}` ||
        (taskName && (slugifyHeading(taskName) === slugifyHeading(targetNodeId) || taskName.includes(targetNodeId)));

      if (isMatch) {
        // Find line number where this task starts
        const matchPos = match.index;
        const textBefore = boundedMarkdown.slice(0, matchPos);
        const lineNum = textBefore.split(/\r?\n/).length;

        return {
          status: 'resolved',
          tier: 1,
          lineNumber: lineNum,
          confidence: 1.0,
        };
      }
    }

    // Direct search for targetNodeId in line contents if it resembles an AST identifier
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(targetNodeId)) {
        return {
          status: 'resolved',
          tier: 1,
          lineNumber: i + 1,
          confidence: 1.0,
        };
      }
    }
  }

  // --------------------------------------------------------------------------
  // Tier 2: Heading Slug (slugified heading anchor)
  // --------------------------------------------------------------------------
  const targetHeading =
    annotation.anchor_type === 'heading'
      ? slugifyHeading(annotation.anchor_target)
      : slugifyHeading(annotation.anchor_target);

  if (targetHeading) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const rawTitle = headingMatch[2].trim();
        const cleanTitle = rawTitle
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replace(/[*_`]/g, '')
          .trim();
        const slug = slugifyHeading(cleanTitle);

        if (slug === targetHeading || slug.includes(targetHeading) || targetHeading.includes(slug)) {
          return {
            status: 'resolved',
            tier: 2,
            lineNumber: i + 1,
            confidence: 0.95,
          };
        }
      }
    }
  }

  // --------------------------------------------------------------------------
  // Tier 3: Context Fingerprint (normalized 32-character fuzzy hash of surrounding text)
  // --------------------------------------------------------------------------
  const targetFingerprint =
    annotation.anchor_type === 'fingerprint'
      ? annotation.anchor_target
      : computeContextFingerprint(annotation.text || annotation.anchor_target);

  if (targetFingerprint && targetFingerprint.length >= 8) {
    // Sliding 3-line window context fingerprint matching
    for (let i = 0; i < lines.length; i++) {
      // 1-line check
      const lineFp = computeContextFingerprint(lines[i]);
      if (lineFp === targetFingerprint) {
        return {
          status: 'resolved',
          tier: 3,
          lineNumber: i + 1,
          confidence: 0.8,
        };
      }

      // 3-line window check
      if (i + 2 < lines.length) {
        const windowText = lines.slice(i, i + 3).join(' ');
        const windowFp = computeContextFingerprint(windowText);
        if (windowFp === targetFingerprint) {
          return {
            status: 'resolved',
            tier: 3,
            lineNumber: i + 1,
            confidence: 0.8,
          };
        }
      }

      // Normalized text containment check (resilient to minor edits / whitespace changes)
      const normLine = normalizeForMatching(lines[i]);
      const normAnnotationText = normalizeForMatching(annotation.text || '');
      if (normAnnotationText.length >= 10 && normLine.includes(normAnnotationText)) {
        return {
          status: 'resolved',
          tier: 3,
          lineNumber: i + 1,
          confidence: 0.8,
        };
      }
    }
  }

  // --------------------------------------------------------------------------
  // Tier 4: Line Number Fallback (approximate line index with re-anchored flag)
  // --------------------------------------------------------------------------
  const fallbackLine =
    annotation.anchor_offset !== undefined && annotation.anchor_offset !== null
      ? annotation.anchor_offset
      : annotation.anchor_type === 'line'
        ? parseInt(annotation.anchor_target, 10)
        : null;

  if (fallbackLine !== null && !Number.isNaN(fallbackLine) && fallbackLine > 0 && fallbackLine <= lines.length) {
    return {
      status: 're-anchored',
      tier: 4,
      lineNumber: fallbackLine,
      confidence: 0.5,
      notice: 'Line fallback',
    };
  }

  // --------------------------------------------------------------------------
  // Orphan Quarantine
  // --------------------------------------------------------------------------
  return {
    status: 'orphaned',
    tier: null,
    lineNumber: null,
    confidence: 0.0,
    notice: 'Section or content completely removed or unrecognizable',
  };
}
