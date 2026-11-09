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
        // Return empty data if YAML parsing also fails
        return {
          data: {} as T,
          content: rawContent,
        };
      }
    }

    return {
      data: {} as T,
      content: rawContent,
    };
  }
}
