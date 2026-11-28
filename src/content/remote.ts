/**
 * Remote content — new questions and whole new tests without a store update.
 *
 * The content site holds a small manifest plus one JSON file per test:
 *
 *   https://teemopower.github.io/amp-test-prep/content/manifest.json
 *   {
 *     "schema": 1,
 *     "version": 2,                       // bump on every change
 *     "tests": [
 *       { "id": "airframe", "label": "Airframe", "examQuestions": 100,
 *         "examMinutes": 120, "passMark": 0.7, "file": "airframe.json" },
 *       { "id": "ia", "label": "Inspection Authorization", ... "file": "ia.json" }
 *     ]
 *   }
 *
 * Each file is a Question[] in the same schema as the bundled banks. Rules
 * for whoever publishes content:
 *   - Keep existing questions in the same order and APPEND new ones, so the
 *     free first-50 never shifts under a user.
 *   - A remote bank only replaces a bundled one when it has at least as many
 *     valid questions (a broken or partial file can't shrink the app's bank).
 *   - Bump "version". The app ignores manifests that aren't newer than what
 *     it already has.
 *
 * On launch the app loads its cached copy (works offline), then checks the
 * manifest in the background. Anything invalid is skipped; any network or
 * parse failure leaves the current content untouched. This downloads data
 * only, never code.
 */
import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { asQuestionArray, loadContent, useContentStore, type RemoteBank } from './loader';
import { BUILTIN_TESTS, parseTestDef, type ContentError, type Question, type TestDef } from './types';

export const CONTENT_BASE_URL = 'https://teemopower.github.io/amp-test-prep/content/';
const MANIFEST_URL = `${CONTENT_BASE_URL}manifest.json`;
const MAX_FILE_CHARS = 8_000_000;
const MAX_TESTS = 12;
const TIMEOUT_MS = 20_000;

function cacheFile(): File | null {
  if (Platform.OS === 'web') return null;
  const dir = new Directory(Paths.document, 'content');
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  return new File(dir, 'remote-bank.json');
}

class HttpError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { 'Cache-Control': 'no-cache' } });
    if (!res.ok) throw new HttpError(res.status);
    const text = await res.text();
    if (text.length > MAX_FILE_CHARS) throw new Error('file too large');
    return text;
  } finally {
    clearTimeout(timer);
  }
}

/** Shape check for a cached bank (it was validated before it was written, but files can rot). */
function isRemoteBank(v: unknown): v is RemoteBank {
  if (typeof v !== 'object' || v === null) return false;
  const b = v as Record<string, unknown>;
  return typeof b.version === 'number' && Array.isArray(b.tests) && typeof b.banks === 'object' && b.banks !== null;
}

/** Load the cached download, if any, into the live bank. Never throws. */
export async function loadCachedContent(): Promise<void> {
  try {
    const file = cacheFile();
    if (!file?.exists) return;
    const parsed: unknown = JSON.parse(await file.text());
    if (isRemoteBank(parsed)) useContentStore.getState().setRemote(parsed);
  } catch (error) {
    console.warn('[content] cached bank unreadable, using bundled content:', error);
  }
}

export interface UpdateResult {
  updated: boolean;
  version: number;
  added?: number;
  errors?: ContentError[];
  message?: string;
}

/**
 * Check the content site for a newer bank; download, validate and cache it.
 * Never throws: any failure leaves the current content in place.
 */
export async function checkForContentUpdate(): Promise<UpdateResult> {
  const current = loadContent();
  try {
    if (Platform.OS === 'web') return { updated: false, version: current.version };
    let manifestText: string;
    try {
      manifestText = await fetchText(MANIFEST_URL);
    } catch (error) {
      // No manifest published yet: nothing to download, the bundled questions are current.
      if (error instanceof HttpError && error.status === 404) return { updated: false, version: current.version };
      throw error;
    }
    const manifest: unknown = JSON.parse(manifestText);
    if (typeof manifest !== 'object' || manifest === null) throw new Error('manifest is not an object');
    const m = manifest as Record<string, unknown>;
    if (m.schema !== 1 || typeof m.version !== 'number' || !Array.isArray(m.tests)) {
      throw new Error('manifest has an unknown format');
    }
    if (m.version <= current.version) return { updated: false, version: current.version };

    const tests: TestDef[] = [];
    const files: Record<string, string> = {};
    for (const raw of m.tests.slice(0, MAX_TESTS)) {
      const def = parseTestDef(raw);
      const file = (raw as Record<string, unknown>).file;
      if (!def || typeof file !== 'string' || !/^[a-z0-9-]+\.json$/.test(file)) continue;
      tests.push(def);
      files[def.id] = file;
    }
    if (tests.length === 0) throw new Error('manifest lists no usable tests');

    const testIds = [...new Set([...BUILTIN_TESTS.map((t) => t.id), ...tests.map((t) => t.id)])];
    const errors: ContentError[] = [];
    const banks: Record<string, Question[]> = {};
    for (const t of tests) {
      const text = await fetchText(CONTENT_BASE_URL + files[t.id]);
      const questions = asQuestionArray(JSON.parse(text), files[t.id], testIds, errors).filter(
        (q) => q.test === t.id,
      );
      if (questions.length > 0) banks[t.id] = questions;
    }
    if (Object.keys(banks).length === 0) throw new Error('no valid questions downloaded');

    const bank: RemoteBank = { version: m.version, tests: tests.filter((t) => banks[t.id]), banks };
    const before = current.counts.total;
    const file = cacheFile();
    if (file) await file.write(JSON.stringify(bank));
    useContentStore.getState().setRemote(bank);
    const after = loadContent().counts.total;
    return { updated: true, version: m.version, added: Math.max(0, after - before), errors };
  } catch (error) {
    // Keep the technical reason in the log; show people something they can act on.
    console.warn('[content] update check failed:', error);
    const offline = error instanceof TypeError || (error instanceof Error && error.name === 'AbortError');
    return {
      updated: false,
      version: current.version,
      message: offline
        ? "Couldn't reach the question server. Check your connection and try again."
        : "Couldn't check for new questions right now. Please try again later.",
    };
  }
}
