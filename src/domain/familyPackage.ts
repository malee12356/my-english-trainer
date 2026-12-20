import { parseImport, planImport } from './importer';
import { decodeSetup, encodeSetup, type SetupConfig } from './parental';
import type { Category, Item, Settings } from './types';

export const FAMILY_SCHEMA = 'personal-english-trainer/family';
export const MAX_FAMILY_BYTES = 2 * 1024 * 1024;

export interface FamilyPackage {
  setup: SetupConfig;
  vocab?: string;
  assignment?: Settings['activeHomework'];
}

function validateVocab(source?: string) {
  if (!source?.trim()) return null;
  if (new TextEncoder().encode(source).length > MAX_FAMILY_BYTES) throw new Error('size');
  const parsed = parseImport(source);
  if (parsed.fatal || !parsed.rows.length || parsed.rows.some(r => !r.draft)) throw new Error('vocab');
  return parsed;
}

export function previewVocab(source?: string) {
  return validateVocab(source)?.rows.length ?? 0;
}

function readAssignment(value: unknown): Settings['activeHomework'] {
  if (value === undefined) return undefined;
  if (!value || typeof value !== 'object') throw new Error('assignment');
  const a = value as Record<string, unknown>;
  if (typeof a.unit === 'string' && a.unit.trim() && a.unit === a.unit.trim() && a.unit.length <= 160)
    return { unit: a.unit };
  if (typeof a.pageFrom === 'number' && typeof a.pageTo === 'number' &&
      Number.isInteger(a.pageFrom) && Number.isInteger(a.pageTo) &&
      a.pageFrom >= 1 && a.pageFrom <= a.pageTo && a.pageTo <= 99999)
    return { pageFrom: a.pageFrom, pageTo: a.pageTo };
  throw new Error('assignment');
}

export function writeFamilyPackage(data: FamilyPackage): string {
  const serialized = JSON.stringify({
    schema: FAMILY_SCHEMA,
    version: 1,
    setup: encodeSetup(data.setup),
    ...(data.vocab?.trim() ? { vocab: data.vocab } : {}),
    assignment: data.assignment,
  });
  // Validate exactly what the other device will read.
  readFamilyPackage(serialized);
  return serialized;
}

export function readFamilyPackage(text: string): FamilyPackage {
  if (new TextEncoder().encode(text).length > MAX_FAMILY_BYTES) throw new Error('size');
  const p: unknown = JSON.parse(text);
  if (!p || typeof p !== 'object') throw new Error('package');
  const o = p as Record<string, unknown>;
  if (o.schema !== FAMILY_SCHEMA || o.version !== 1 || typeof o.setup !== 'string' ||
      !/^PET1-[A-Za-z0-9_-]{20,2000}$/.test(o.setup)) throw new Error('package');
  const setup = decodeSetup(o.setup);
  if (!setup || (o.vocab !== undefined && typeof o.vocab !== 'string')) throw new Error('package');
  validateVocab(o.vocab);
  return { setup, vocab: o.vocab, assignment: readAssignment(o.assignment) };
}

/** A parent package adds new items; it never replaces existing vocabulary or its history. */
export function planFamilyVocab(source: string | undefined, items: Item[], categories: Category[]) {
  const parsed = validateVocab(source);
  if (!parsed) return null;
  const plan = planImport(parsed, items, categories.map(c => c.id));
  for (const row of plan.rows) if (row.status !== 'new') row.action = 'skip';
  const adding = new Set(plan.rows.flatMap(r => r.action === 'skip' ? [] : r.draft?.categories.map(c => c.id) ?? []));
  return { ...plan, newCategories: plan.newCategories.filter(c => adding.has(c.id)) };
}
