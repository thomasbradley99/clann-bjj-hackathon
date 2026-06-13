/**
 * /optimise/[video]/[run_id] — drill-down for a single optimiser run.
 *
 * Reads:
 *   <repo>/bjj-ai-testing/videos/<video>/optimiser_runs/<run_id>/trajectory.json
 *   <repo>/bjj-ai-testing/videos/<video>/optimiser_runs/<run_id>/<gen.result_dir>/result.json
 *   <repo>/bjj-ai-testing/videos/<video>/outputs/<traj.ground_truth_pipeline>/result.json (optional)
 *
 * Schema lives in
 *   bjj-ai-testing/videos/ryan-thomas/optimiser_runs/README.md
 */

import fs from 'node:fs';
import path from 'node:path';
import OptimiseRunClient, { Trajectory, GenWithResult } from './OptimiseRunClient';

export const dynamic = 'force-dynamic';

const REPO_ROOT = path.resolve(process.cwd(), '..', '..');

interface PageProps {
  params: Promise<{ video: string; run_id: string }>;
}

function readJSON(p: string): any | null {
  try {
    return JSON.parse(fs.readFileSync(p, 'utf-8'));
  } catch {
    return null;
  }
}

function readText(p: string): string | null {
  try {
    return fs.readFileSync(p, 'utf-8');
  } catch {
    return null;
  }
}

export default async function OptimiseRunPage({ params }: PageProps) {
  const { video, run_id } = await params;
  const runDir = path.join(REPO_ROOT, 'bjj-ai-testing', 'videos', video, 'optimiser_runs', run_id);
  const trajPath = path.join(runDir, 'trajectory.json');

  const traj = readJSON(trajPath) as Trajectory | null;
  if (!traj) {
    return (
      <div className="min-h-screen bg-black text-red-400 p-8 font-mono">
        <h1 className="text-xl mb-2">/optimise load error</h1>
        <pre>run dir: {runDir}</pre>
        <pre>missing or unreadable trajectory.json</pre>
        <p className="mt-4 text-white/60">
          Schema: <code>bjj-ai-testing/videos/ryan-thomas/optimiser_runs/README.md</code>
        </p>
      </div>
    );
  }

  const generations: GenWithResult[] = (traj.generations || []).map((g) => {
    const genDir = path.join(runDir, g.result_dir);
    return {
      ...g,
      result: readJSON(path.join(genDir, 'result.json')),
      prompt: readText(path.join(genDir, 'prompt.txt')),
      promptDiff: readText(path.join(genDir, 'prompt_diff_from_parent.txt')),
      mutationRationale: readText(path.join(genDir, 'mutation_rationale.txt')),
    };
  });

  // Optional GT row pulled from the same /outputs/ tree the /bench page reads.
  let groundTruthResult: any | null = null;
  if (traj.ground_truth_pipeline) {
    groundTruthResult = readJSON(
      path.join(REPO_ROOT, 'bjj-ai-testing', 'videos', video, 'outputs', traj.ground_truth_pipeline, 'result.json')
    );
  }

  return (
    <OptimiseRunClient
      trajectory={traj}
      generations={generations}
      groundTruthResult={groundTruthResult}
    />
  );
}
