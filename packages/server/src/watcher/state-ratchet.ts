import crypto from 'node:crypto';
import path from 'node:path';
import type { StreamEventType } from '@gsd-viz/shared';
import { parsePlan } from '../parser/plan.js';
import { parseRoadmap } from '../parser/roadmap.js';
import { parseState } from '../parser/state.js';
import { parseRequirements } from '../parser/requirements.js';

export interface FileSectionHashes {
  fullHash: string;
  sectionHashes: Record<string, string>;
}

export interface DeltaEvent {
  type: StreamEventType;
  payload: unknown;
}

export function hashString(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

/**
 * StateRatchet maintains SHA-256 section hashes for planning documents
 * and computes granular differential state updates.
 */
export class StateRatchet {
  private hashStore: Map<string, FileSectionHashes> = new Map();

  /**
   * Resets or sets initial section hashes for a path.
   */
  public setHashes(filePath: string, hashes: FileSectionHashes): void {
    this.hashStore.set(path.normalize(filePath), hashes);
  }

  /**
   * Retrieves stored hashes for a file.
   */
  public getHashes(filePath: string): FileSectionHashes | undefined {
    return this.hashStore.get(path.normalize(filePath));
  }

  /**
   * Clears all stored hashes.
   */
  public clear(): void {
    this.hashStore.clear();
  }

  /**
   * Extracts section-level hashes for a given planning document.
   */
  public extractSectionHashes(filePath: string, fileContent: string): FileSectionHashes {
    const fullHash = hashString(fileContent);
    const sectionHashes: Record<string, string> = { full: fullHash };
    const normalized = path.normalize(filePath).toLowerCase();

    if (normalized.endsWith('plan.md')) {
      // Frontmatter section
      const fmMatch = fileContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (fmMatch) {
        sectionHashes['frontmatter'] = hashString(fmMatch[1].trim());
      }

      // Tasks block or task elements
      const tasksBlockMatch = fileContent.match(/<tasks>([\s\S]*?)<\/tasks>/i);
      if (tasksBlockMatch) {
        sectionHashes['tasks'] = hashString(tasksBlockMatch[1].trim());

        // Also hash individual tasks if present
        const taskRegex = /<task\s+([^>]*?)>([\s\S]*?)<\/task>/gi;
        let match: RegExpExecArray | null;
        let idx = 0;
        while ((match = taskRegex.exec(tasksBlockMatch[1])) !== null) {
          const taskContent = match[0].trim();
          sectionHashes[`task-${idx}`] = hashString(taskContent);
          idx++;
        }
      } else {
        // Fallback markdown checklist
        const checklists = fileContent.match(/^[-*]\s*\[[ xX]\].*$/gm);
        if (checklists) {
          sectionHashes['tasks'] = hashString(checklists.join('\n'));
        }
      }

      // Objective section
      const objMatch = fileContent.match(/<objective>([\s\S]*?)<\/objective>/i);
      if (objMatch) {
        sectionHashes['objective'] = hashString(objMatch[1].trim());
      }
    } else if (normalized.endsWith('roadmap.md')) {
      // Phase checklist & Phase detail blocks
      const phasesListMatch = fileContent.match(/##\s+Phases\s*([\s\S]*?)(?=##|$)/i);
      if (phasesListMatch) {
        sectionHashes['phasesList'] = hashString(phasesListMatch[1].trim());
      }
      const phaseDetailsMatch = fileContent.match(/###\s+Phase\s+.*$/gim);
      if (phaseDetailsMatch) {
        sectionHashes['phaseHeaders'] = hashString(phaseDetailsMatch.join('\n'));
      }
    } else if (normalized.endsWith('state.md')) {
      // Metrics / frontmatter
      const fmMatch = fileContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
      if (fmMatch) {
        sectionHashes['metrics'] = hashString(fmMatch[1].trim());
      }
      const posMatch = fileContent.match(/##\s+Current Position\s*([\s\S]*?)(?=##|$)/i);
      if (posMatch) {
        sectionHashes['position'] = hashString(posMatch[1].trim());
      }
      const decMatch = fileContent.match(/###\s+Decisions\s*([\s\S]*?)(?=###|##|$)/i);
      if (decMatch) {
        sectionHashes['decisions'] = hashString(decMatch[1].trim());
      }
    } else if (normalized.endsWith('requirements.md')) {
      sectionHashes['requirements'] = fullHash;
    }

    return { fullHash, sectionHashes };
  }

  /**
   * Processes file change and determines if granular delta event should be emitted.
   */
  public processFileChange(filePath: string, fileContent: string): DeltaEvent | null {
    const normPath = path.normalize(filePath);
    const newHashes = this.extractSectionHashes(filePath, fileContent);
    const prevHashes = this.hashStore.get(normPath);

    // If file content is identical to previously recorded state, suppress update
    if (prevHashes && prevHashes.fullHash === newHashes.fullHash) {
      return null;
    }

    // Update stored hashes
    this.hashStore.set(normPath, newHashes);

    const baseName = path.basename(filePath);
    const lowerName = baseName.toLowerCase();

    // Differential parsing based on file category
    if (lowerName.endsWith('plan.md')) {
      // Check if plan sections changed
      const plan = parsePlan(fileContent, baseName);
      return {
        type: 'PLAN_UPDATED',
        payload: plan,
      };
    }

    if (lowerName === 'roadmap.md') {
      const parsed = parseRoadmap(fileContent);
      // If we have phases, emit first phase or full update
      if (parsed.phases.length > 0) {
        // Emit PHASE_UPDATED for changed phase if detectable, or first phase
        return {
          type: 'PHASE_UPDATED',
          payload: parsed.phases[0],
        };
      }
      return {
        type: 'FILE_CHANGED',
        payload: {
          filePath,
          action: 'change',
          sectionHashes: newHashes.sectionHashes,
        },
      };
    }

    if (lowerName === 'state.md') {
      const state = parseState(fileContent);
      return {
        type: 'STATE_SNAPSHOT',
        payload: {
          state,
          lastUpdated: new Date().toISOString(),
        },
      };
    }

    if (lowerName === 'requirements.md') {
      const requirements = parseRequirements(fileContent);
      return {
        type: 'FILE_CHANGED',
        payload: {
          filePath,
          action: 'change',
          sectionHashes: newHashes.sectionHashes,
          data: requirements,
        },
      };
    }

    // Default granular file change event
    return {
      type: 'FILE_CHANGED',
      payload: {
        filePath,
        action: 'change',
        sectionHashes: newHashes.sectionHashes,
      },
    };
  }

  /**
   * Handles file deletion
   */
  public processFileUnlink(filePath: string): DeltaEvent {
    const normPath = path.normalize(filePath);
    this.hashStore.delete(normPath);
    return {
      type: 'FILE_CHANGED',
      payload: {
        filePath,
        action: 'unlink',
      },
    };
  }
}
