import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export type HarnessType =
  | 'antigravity'
  | 'opencode'
  | 'claude'
  | 'pi'
  | 'ilmucode'
  | 'codex'
  | 'cursor'
  | 'windsurf'
  | 'manual';

export interface ProvenanceEvent {
  hash: string;
  shortHash: string;
  author: string;
  date: string;
  subject: string;
  harness: HarnessType;
  confidence: 'high' | 'medium' | 'inferred';
  phase?: string | null;
  milestone?: string | null;
}

export interface ProvenanceFeedResponse {
  events: ProvenanceEvent[];
  harnessStats: Record<HarnessType, number>;
  totalCommits: number;
  timestamp: string;
}

export class ProvenanceService {
  private workspaceRoot: string;
  private cachedResponse: ProvenanceFeedResponse | null = null;
  private cacheExpiresAt: number = 0;
  private readonly CACHE_TTL_MS = 5000;

  constructor(workspaceRoot: string) {
    this.workspaceRoot = workspaceRoot;
  }

  public setWorkspaceRoot(newRoot: string) {
    this.workspaceRoot = newRoot;
    this.cachedResponse = null;
    this.cacheExpiresAt = 0;
  }

  public async getFeed(force: boolean = false): Promise<ProvenanceFeedResponse> {
    const now = Date.now();
    if (!force && this.cachedResponse && now < this.cacheExpiresAt) {
      return this.cachedResponse;
    }

    const events: ProvenanceEvent[] = [];
    const harnessStats: Record<HarnessType, number> = {
      antigravity: 0,
      opencode: 0,
      claude: 0,
      pi: 0,
      ilmucode: 0,
      codex: 0,
      cursor: 0,
      windsurf: 0,
      manual: 0,
    };

    try {
      // Execute git log with delimiter for machine-readable parsing
      // %H: hash, %an: author, %ad: date, %s: subject, %b: body
      const delimiter = '---GSD_COMMIT_DELIMITER---';
      const format = `%H%x1f%an%x1f%ad%x1f%s%x1f%b${delimiter}`;

      const { stdout } = await execFileAsync(
        'git',
        ['log', '-n', '120', `--format=${format}`, '--date=iso'],
        { cwd: this.workspaceRoot, maxBuffer: 10 * 1024 * 1024 }
      );

      const commitChunks = stdout.split(delimiter).filter((chunk) => chunk.trim());

      for (const chunk of commitChunks) {
        const parts = chunk.split('\x1f');
        if (parts.length < 4) continue;

        const hash = parts[0].trim();
        const author = parts[1].trim();
        const date = parts[2].trim();
        const subject = parts[3].trim();
        const body = (parts[4] || '').trim();
        const fullText = `${author} ${subject} ${body}`.toLowerCase();

        let harness: HarnessType = 'manual';
        let confidence: 'high' | 'medium' | 'inferred' = 'inferred';

        // Provenance heuristics
        if (fullText.includes('antigravity') || fullText.includes('gemini') || author.includes('antigravity')) {
          harness = 'antigravity';
          confidence = 'high';
        } else if (fullText.includes('opencode') || author.includes('opencode')) {
          harness = 'opencode';
          confidence = 'high';
        } else if (fullText.includes('claude') || fullText.includes('anthropic') || author.includes('claude')) {
          harness = 'claude';
          confidence = 'high';
        } else if (fullText.includes('ilmucode') || author.includes('ilmucode')) {
          harness = 'ilmucode';
          confidence = 'high';
        } else if (fullText.includes('pi') && (fullText.includes('pi-coding') || author.includes('pi'))) {
          harness = 'pi';
          confidence = 'high';
        } else if (fullText.includes('codex') || author.includes('codex')) {
          harness = 'codex';
          confidence = 'high';
        } else if (fullText.includes('cursor') || author.includes('cursor')) {
          harness = 'cursor';
          confidence = 'high';
        } else if (fullText.includes('windsurf') || author.includes('codeium')) {
          harness = 'windsurf';
          confidence = 'high';
        } else if (
          subject.startsWith('feat(phase-') ||
          subject.startsWith('docs(phase-') ||
          subject.startsWith('chore(phase-') ||
          subject.startsWith('test(phase-') ||
          subject.startsWith('fix(phase-')
        ) {
          // GSD automated convention commit: inferred as agent harness
          harness = 'antigravity'; // default agent harness in current environment
          confidence = 'medium';
        }

        harnessStats[harness] = (harnessStats[harness] || 0) + 1;

        // Phase extraction
        let phase: string | null = null;
        const phaseMatch = subject.match(/phase[- ](\d+)/i) || body.match(/phase[- ](\d+)/i);
        if (phaseMatch) {
          phase = phaseMatch[1];
        }

        // Milestone extraction
        let milestone: string | null = null;
        const msMatch = subject.match(/v\d+\.\d+/i) || body.match(/v\d+\.\d+/i);
        if (msMatch) {
          milestone = msMatch[0];
        }

        events.push({
          hash,
          shortHash: hash.slice(0, 7),
          author,
          date,
          subject,
          harness,
          confidence,
          phase,
          milestone,
        });
      }
    } catch {
      // Non-git repo or git error
    }

    const response: ProvenanceFeedResponse = {
      events,
      harnessStats,
      totalCommits: events.length,
      timestamp: new Date().toISOString(),
    };

    this.cachedResponse = response;
    this.cacheExpiresAt = now + this.CACHE_TTL_MS;
    return response;
  }
}
