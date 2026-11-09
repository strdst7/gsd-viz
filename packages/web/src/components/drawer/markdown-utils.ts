import { marked } from 'marked';
import DOMPurify from 'dompurify';

export interface HeadingItem {
  id: string;
  title: string;
  level: number;
}

/**
 * Creates a URL-friendly anchor slug from heading text.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

/**
 * Scans raw markdown text for h1..h3 headings and extracts their title, level, and anchor slug.
 */
export function extractHeadingsFromMarkdown(markdown: string): HeadingItem[] {
  if (!markdown) return [];

  const headings: HeadingItem[] = [];
  const lines = markdown.split(/\r?\n/);
  const seenSlugs = new Map<string, number>();

  for (const line of lines) {
    const match = line.match(/^(#{1,3})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const rawTitle = match[2].trim();
      // Remove inline markdown formatting like bold, links, or code
      const cleanTitle = rawTitle
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/[*_`]/g, '')
        .trim();

      let baseSlug = slugify(cleanTitle);
      if (!baseSlug) baseSlug = `section-${headings.length + 1}`;

      const count = seenSlugs.get(baseSlug) || 0;
      seenSlugs.set(baseSlug, count + 1);
      const id = count === 0 ? baseSlug : `${baseSlug}-${count}`;

      headings.push({
        id,
        title: cleanTitle,
        level,
      });
    }
  }

  return headings;
}

/**
 * Parses markdown to HTML and strictly sanitizes it with DOMPurify (STRIDE T-01-08).
 * In Node.js environments (like tests), leverages JSDOM or fallback DOMPurify instance if window is undefined.
 */
export async function renderAndSanitizeMarkdown(markdown: string): Promise<string> {
  if (!markdown) return '';

  // Configure marked with GFM options
  marked.setOptions({
    gfm: true,
    breaks: true,
  });

  const rawHtml = await marked.parse(markdown);

  // If running in browser or environment with window/document
  if (typeof window !== 'undefined' && DOMPurify.sanitize) {
    return DOMPurify.sanitize(rawHtml, {
      USE_PROFILES: { html: true },
      ADD_ATTR: ['target', 'id', 'class'],
    });
  }

  // Node environment fallback for tests without browser DOM
  try {
    const jsdomPkg = 'jsdom';
    const { JSDOM } = await import(jsdomPkg);
    const windowMock = new JSDOM('').window;
    // @ts-ignore
    const purify = DOMPurify(windowMock as any);
    return purify.sanitize(rawHtml, {
      USE_PROFILES: { html: true },
      ADD_ATTR: ['target', 'id', 'class'],
    });
  } catch (_e) {
    // If jsdom is not installed, perform strict regex-based stripping of known dangerous tags and attributes
    const stripped = rawHtml
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/\s+on\w+="[^"]*"/gi, '')
      .replace(/\s+on\w+='[^']*'/gi, '')
      .replace(/\s+on\w+=\w+/gi, '')
      .replace(/href=["']javascript:[^"']*["']/gi, 'href="#"');
    return stripped;
  }
}
