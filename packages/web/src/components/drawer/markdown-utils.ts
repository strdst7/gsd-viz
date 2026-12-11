import { marked } from 'marked';
import DOMPurify from 'dompurify';

export interface HeadingItem {
  id: string;
  title: string;
  level: number;
}

export function isCodeOrDataFile(filePath: string): boolean {
  if (!filePath) return false;
  const ext = filePath.split(/[/\\]/).pop()?.split('.').pop()?.toLowerCase();
  const codeExts = new Set([
    'ts', 'tsx', 'js', 'jsx', 'json', 'yaml', 'yml', 'css', 'scss',
    'html', 'sh', 'bash', 'ps1', 'sql', 'toml', 'env', 'py', 'rs', 'go'
  ]);
  return Boolean(ext && codeExts.has(ext));
}

/**
 * Preprocesses GSD-specific file structures (YAML frontmatter blocks and custom XML tags
 * like <objective>, <tasks>, <task>, <context>, etc.) into standard, beautiful GitHub-flavored markdown.
 * For raw code and configuration files, formats them into a titled, syntax-highlighted code block.
 */
export function preprocessGSDMarkdown(raw: string, filePath?: string): string {
  if (!raw) return '';

  // If this is a source code or data file (e.g. .ts, .json, .yaml) rather than a markdown doc,
  // wrap it into a clean titled syntax-highlighted code block for rendered view.
  if (filePath && isCodeOrDataFile(filePath)) {
    const ext = filePath.split(/[/\\]/).pop()?.split('.').pop()?.toLowerCase() || '';
    const lang = ext === 'ts' || ext === 'tsx' ? 'typescript' : ext === 'js' || ext === 'jsx' ? 'javascript' : ext;
    const fileName = filePath.split(/[/\\]/).pop() || filePath;
    return `## \`${fileName}\`\n\n\`\`\`${lang}\n${raw.trim()}\n\`\`\`\n`;
  }

  let md = raw;

  // 1. Convert frontmatter to a syntax-highlighted YAML block
  md = md.replace(/^---\r?\n([\s\S]*?)\r?\n---[^\r\n]*/m, (_match, yamlContent) => {
    return '```yaml\n' + yamlContent.trim() + '\n```\n';
  });

  // 2. Convert <objective>...</objective>
  md = md.replace(/<objective>([\s\S]*?)<\/objective>/gi, (_match, content) => {
    return '\n## Objective\n\n' + content.trim() + '\n\n';
  });

  // 3. Convert <execution_context>...</execution_context>
  md = md.replace(/<execution_context>([\s\S]*?)<\/execution_context>/gi, (_match, content) => {
    return '\n## Execution Context\n\n```text\n' + content.trim() + '\n```\n\n';
  });

  // 4. Convert <context>...</context>
  md = md.replace(/<context>([\s\S]*?)<\/context>/gi, (_match, content) => {
    return '\n## Context\n\n```text\n' + content.trim() + '\n```\n\n';
  });

  // 5. Convert <tasks> and <task> elements
  md = md.replace(/<tasks>([\s\S]*?)<\/tasks>/gi, (_match, tasksContent) => {
    const formattedTasks = tasksContent.replace(/<task\s+([^>]*?)>([\s\S]*?)<\/task>/gi, (_tm: string, attrs: string, body: string) => {
      const typeMatch = attrs.match(/type=['"]([^"']+)['"]/);
      const taskType = typeMatch ? typeMatch[1] : 'auto';
      const nameMatch = body.match(/<name>([\s\S]*?)<\/name>/i);
      const name = nameMatch ? nameMatch[1].trim() : 'Task';
      const filesMatch = body.match(/<files>([\s\S]*?)<\/files>/i);
      const actionMatch = body.match(/<action>([\s\S]*?)<\/action>/i);
      const verifyMatch = body.match(/<verify>([\s\S]*?)<\/verify>/i);
      const doneMatch = body.match(/<done>([\s\S]*?)<\/done>/i);

      let out = '\n### ' + name + ' `[' + taskType + ']`\n\n';
      if (filesMatch) out += '**Files:** `' + filesMatch[1].trim() + '`\n\n';
      if (actionMatch) out += '**Action:**\n' + actionMatch[1].trim() + '\n\n';
      if (verifyMatch) out += '**Verify:**\n```bash\n' + verifyMatch[1].trim() + '\n```\n\n';
      if (doneMatch) out += '**Done:** ' + doneMatch[1].trim() + '\n\n';
      return out;
    });
    return '\n## Tasks\n\n' + formattedTasks + '\n\n';
  });

  // 6. Generic unhandled XML tags like <threat_model>, <verification>, <success_criteria>
  md = md.replace(/<([a-zA-Z0-9_-]+)(?:\s+[^>]*)?>([\s\S]*?)<\/\1>/gi, (m, tag, inner) => {
    const lower = tag.toLowerCase();
    if (['div', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'pre', 'code', 'b', 'i', 'p', 'a', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'].includes(lower)) {
      return m;
    }
    const title = tag.replace(/_/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
    return '\n## ' + title + '\n\n' + inner.trim() + '\n\n';
  });

  return md;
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
export function extractHeadingsFromMarkdown(markdown: string, filePath?: string): HeadingItem[] {
  if (!markdown) return [];

  const preprocessed = preprocessGSDMarkdown(markdown, filePath);
  const headings: HeadingItem[] = [];
  const lines = preprocessed.split(/\r?\n/);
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
export async function renderAndSanitizeMarkdown(markdown: string, filePath?: string): Promise<string> {
  if (!markdown) return '';

  // Preprocess GSD XML tags and frontmatter into standard Markdown elements
  const preprocessed = preprocessGSDMarkdown(markdown, filePath);

  // Configure marked with GFM options
  marked.setOptions({
    gfm: true,
    breaks: true,
  });

  const rawHtml = await marked.parse(preprocessed);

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
