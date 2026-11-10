import matter from 'gray-matter';
import yaml from 'yaml';

export interface ParsedFrontmatter<T = Record<string, any>> {
  data: T;
  content: string;
}

/**
 * Parses frontmatter from markdown files.
 * Uses gray-matter as primary parser, falling back to regex extraction
 * if trailing noise or malformed markdown causes gray-matter to fail.
 */
export function parseFrontmatter<T = Record<string, any>>(rawContent: string): ParsedFrontmatter<T> {
  try {
    const parsed = matter(rawContent);
    return {
      data: (parsed.data || {}) as T,
      content: parsed.content || '',
    };
  } catch (_err) {
    // Fallback: regex extraction of block between --- delimiters
    const match = rawContent.match(/^---\r?\n([\s\S]*?)\r?\n---[^\r\n]*\r?\n?([\s\S]*)$/);
    if (match) {
      const rawYaml = match[1];
      const restContent = match[2];
      try {
        const data = (yaml.parse(rawYaml) || {}) as T;
        return {
          data,
          content: restContent,
        };
      } catch (_parseErr) {
        // Tolerant line-by-line key: value fallback for malformed YAML (e.g. unquoted @ or bad indentation)
        const fallbackData: Record<string, any> = {};
        for (const line of rawYaml.split(/\r?\n/)) {
          const m = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
          if (m) {
            const key = m[1];
            let val: any = m[2].trim();
            if (val === 'true') val = true;
            else if (val === 'false') val = false;
            else if (val === '[]') val = [];
            else if (/^\d+$/.test(val)) val = Number(val);
            fallbackData[key] = val;
          }
        }
        return {
          data: fallbackData as T,
          content: restContent,
        };
      }
    }

    return {
      data: {} as T,
      content: rawContent,
    };
  }
}
