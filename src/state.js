import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

export async function loadState(file) {
  try {
    const raw = await readFile(file, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      snapshots: parsed.snapshots ?? {},
      lastBriefDate: parsed.lastBriefDate ?? null,
      recentAlerts: parsed.recentAlerts ?? [],
    };
  } catch {
    return { snapshots: {}, lastBriefDate: null, recentAlerts: [] };
  }
}

export async function saveState(file, state) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(state, null, 2), 'utf8');
}
