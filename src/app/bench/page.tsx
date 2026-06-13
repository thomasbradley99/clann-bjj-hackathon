/**
 * /bench — dev-only benchmarking dashboard for BJJ pipelines.
 *
 * Reads contract-shaped result.json files from
 *   <repo>/bjj-ai-testing/videos/<video>/outputs/*\/result.json
 * and renders each through the production <PositionTimeline> component so the
 * GT line and AI lines are pixel-identical to what users see in production.
 *
 * Optional eval-scores.json (produced by bjj-ai-testing/eval_full.py) supplies
 * per-pipeline composite/sub/sweep/position scores shown next to each chart.
 */

import fs from 'node:fs';
import path from 'node:path';
import BenchClient, { PipelineEntry, EvalScores } from './BenchClient';

export const dynamic = 'force-dynamic'; // always reread from disk in dev

const VIDEO = 'ryan-thomas';

// process.cwd() in `next dev` is the frontend directory.
// Repo root is two levels up.
const REPO_ROOT = path.resolve(process.cwd(), '..', '..');
const OUTPUTS_DIR = path.join(REPO_ROOT, 'bjj-ai-testing', 'videos', VIDEO, 'outputs');

function loadResult(name: string): any | null {
  const p = path.join(OUTPUTS_DIR, name, 'result.json');
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8'));
  } catch {
    return null;
  }
}

function loadEvalScores(): EvalScores | null {
  const p = path.join(OUTPUTS_DIR, '_eval_scores.json');
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8'));
  } catch {
    return null;
  }
}

export default async function BenchPage() {
  let dirEntries: string[] = [];
  try {
    dirEntries = fs
      .readdirSync(OUTPUTS_DIR)
      .filter((name) => {
        const p = path.join(OUTPUTS_DIR, name);
        return fs.statSync(p).isDirectory() && fs.existsSync(path.join(p, 'result.json'));
      });
  } catch (err: any) {
    return (
      <div className="min-h-screen bg-black text-red-400 p-8 font-mono">
        <h1 className="text-xl mb-2">/bench load error</h1>
        <pre>OUTPUTS_DIR: {OUTPUTS_DIR}</pre>
        <pre>{String(err?.message || err)}</pre>
        <p className="mt-4 text-white/60">
          Run the bench first: <code>python bjj-ai-testing/bench_ryan_thomas.py</code>
        </p>
      </div>
    );
  }

  const pipelines: PipelineEntry[] = dirEntries
    .map((name) => ({ name, data: loadResult(name) }))
    .filter((p) => p.data !== null);

  const evalScores = loadEvalScores();

  return <BenchClient pipelines={pipelines} videoName={VIDEO} evalScores={evalScores} />;
}
