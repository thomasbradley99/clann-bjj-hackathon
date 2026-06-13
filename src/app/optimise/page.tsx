/**
 * /optimise — index of all prompt-optimiser runs across all eval videos.
 *
 * Reads from
 *   <repo>/bjj-ai-testing/videos/<video>/optimiser_runs/<run_id>/trajectory.json
 *
 * No data inferred / nothing fetched — same on-disk pattern as /bench.
 */

import fs from 'node:fs';
import path from 'node:path';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

const REPO_ROOT = path.resolve(process.cwd(), '..', '..');
const VIDEOS_DIR = path.join(REPO_ROOT, 'bjj-ai-testing', 'videos');

interface RunSummary {
  video: string;
  run_id: string;
  baseline_fitness: number;
  current_best_fitness: number;
  current_best_gen: number;
  num_generations: number;
  started_at: string;
  finished_at: string | null;
  model: string;
}

function listRuns(): RunSummary[] {
  const out: RunSummary[] = [];
  let videos: string[] = [];
  try {
    videos = fs
      .readdirSync(VIDEOS_DIR)
      .filter((v) => fs.statSync(path.join(VIDEOS_DIR, v)).isDirectory());
  } catch {
    return out;
  }

  for (const video of videos) {
    const runsDir = path.join(VIDEOS_DIR, video, 'optimiser_runs');
    if (!fs.existsSync(runsDir)) continue;

    let entries: string[] = [];
    try {
      entries = fs
        .readdirSync(runsDir)
        .filter((r) => fs.statSync(path.join(runsDir, r)).isDirectory());
    } catch {
      continue;
    }

    for (const run_id of entries) {
      const trajPath = path.join(runsDir, run_id, 'trajectory.json');
      if (!fs.existsSync(trajPath)) continue;
      try {
        const traj = JSON.parse(fs.readFileSync(trajPath, 'utf-8'));
        out.push({
          video,
          run_id,
          baseline_fitness: traj.baseline_fitness ?? 0,
          current_best_fitness: traj.current_best_fitness ?? 0,
          current_best_gen: traj.current_best_gen ?? 0,
          num_generations: Array.isArray(traj.generations) ? traj.generations.length : 0,
          started_at: traj.started_at ?? '',
          finished_at: traj.finished_at ?? null,
          model: traj.model ?? 'unknown',
        });
      } catch {
        // skip broken trajectories — they show in the per-run page
      }
    }
  }

  out.sort((a, b) => (a.started_at < b.started_at ? 1 : -1));
  return out;
}

export default function OptimiseIndexPage() {
  const runs = listRuns();

  return (
    <div className="min-h-screen bg-black text-white p-4 lg:p-8">
      <header className="mb-6">
        <h1 className="text-3xl lg:text-4xl font-display text-[#FFD700]">OPTIMISER · RUNS</h1>
        <p className="text-sm text-[#FFD700]/60 mt-2 font-display">
          Each run is a hill-climb session that mutated the v3-fast Stage-2 prompt against a video&apos;s
          ground-truth. Click into any run to see the fitness curve, the position-timeline before/after,
          and a per-generation breakdown.
        </p>
      </header>

      {runs.length === 0 ? (
        <div className="border border-red-500/40 p-4 text-red-400 text-sm font-mono">
          No optimiser runs found.
          <div className="mt-2 text-white/70">
            Drop a run at <code>bjj-ai-testing/videos/&lt;video&gt;/optimiser_runs/&lt;run_id&gt;/</code> with a{' '}
            <code>trajectory.json</code> inside. See{' '}
            <code>bjj-ai-testing/videos/ryan-thomas/optimiser_runs/README.md</code> for the schema.
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {runs.map((r) => {
            const delta = r.current_best_fitness - r.baseline_fitness;
            const pctGain = r.baseline_fitness > 0 ? (delta / r.baseline_fitness) * 100 : 0;
            const isRunning = !r.finished_at;
            return (
              <Link
                key={`${r.video}/${r.run_id}`}
                href={`/optimise/${r.video}/${r.run_id}`}
                className="block border border-[#FFD700]/30 hover:border-[#FFD700] hover:bg-[#FFD700]/5 transition-colors p-4 font-mono text-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                  <div>
                    <span className="text-[#FFD700] font-bold text-base">{r.run_id}</span>
                    <span className="text-white/50 ml-3">video: {r.video}</span>
                    <span className="text-white/50 ml-3">model: {r.model}</span>
                    {isRunning && (
                      <span className="ml-3 text-[#00ff88] animate-pulse">● running</span>
                    )}
                  </div>
                  <div className="text-xs text-white/50">{r.started_at}</div>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs">
                  <span className="text-white/70">
                    baseline <span className="text-white">{r.baseline_fitness.toFixed(3)}</span>
                  </span>
                  <span className="text-white/70">
                    best <span className="text-[#FFD700] font-bold">{r.current_best_fitness.toFixed(3)}</span>{' '}
                    @ gen {r.current_best_gen}
                  </span>
                  <span className={delta > 0 ? 'text-[#00ff88]' : 'text-white/40'}>
                    {delta >= 0 ? '+' : ''}
                    {delta.toFixed(3)} ({pctGain >= 0 ? '+' : ''}
                    {pctGain.toFixed(1)}%)
                  </span>
                  <span className="text-white/50">{r.num_generations} gens</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      <footer className="mt-10 text-xs text-white/40 font-mono">
        <div>VIDEOS_DIR: bjj-ai-testing/videos/&lt;video&gt;/optimiser_runs/</div>
        <div>data contract: bjj-ai-testing/videos/ryan-thomas/optimiser_runs/README.md</div>
      </footer>
    </div>
  );
}
