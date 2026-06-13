'use client';

import { useMemo, useState } from 'react';
import PositionTimeline from '@/components/PositionTimeline';

export interface PipelineEntry {
  name: string;
  data: any;
}

export interface EvalScores {
  video: string;
  tolerance: number;
  results: Array<{
    name: string;
    status: string;
    composite_score?: number;
    subs?: { f1: number; tp: number; fp: number; fn: number };
    subs_with_type?: { f1: number };
    subs_with_actor?: { f1: number };
    sweeps?: { f1: number };
    positions?: { tier_pct: number };
  }>;
}

interface Props {
  pipelines: PipelineEntry[];
  videoName: string;
  evalScores: EvalScores | null;
}

const REF_NAME = 'ground-truth';

function dominantAttacker(data: any): string {
  const counts: Record<string, number> = {};
  for (const ev of data?.events || []) {
    const a = ev?.attacker;
    if (typeof a === 'string' && a && a !== 'BOTH') counts[a] = (counts[a] || 0) + 1;
  }
  let best = '';
  let bestN = -1;
  for (const [k, v] of Object.entries(counts)) {
    if (v > bestN) { best = k; bestN = v; }
  }
  return best;
}

export default function BenchClient({ pipelines, videoName, evalScores }: Props) {
  const [currentTime, setCurrentTime] = useState(0);

  const scoreByName = useMemo(() => {
    const m: Record<string, EvalScores['results'][number]> = {};
    if (evalScores) for (const r of evalScores.results) m[r.name] = r;
    return m;
  }, [evalScores]);

  const ordered = useMemo(() => {
    const arr = [...pipelines];
    arr.sort((a, b) => {
      if (a.name === REF_NAME) return -1;
      if (b.name === REF_NAME) return 1;
      const sa = scoreByName[a.name]?.composite_score ?? -Infinity;
      const sb = scoreByName[b.name]?.composite_score ?? -Infinity;
      if (sa !== sb) return sb - sa;
      return a.name.localeCompare(b.name);
    });
    return arr;
  }, [pipelines, scoreByName]);

  return (
    <div className="min-h-screen bg-black text-white p-4 lg:p-8">
      <header className="mb-6">
        <h1 className="text-3xl lg:text-4xl font-display text-[#FFD700]">
          BENCH · {videoName.toUpperCase()}
        </h1>
        <p className="text-sm text-[#FFD700]/60 mt-2 font-display">
          Each chart below is the production <code>&lt;PositionTimeline&gt;</code> rendering a
          contract-shaped <code>result.json</code> from <code>bjj-ai-testing/videos/{videoName}/outputs/</code>.
          Top row is ground truth. Below it, candidates are sorted by composite score (highest = closest to GT).
        </p>
        {evalScores && (
          <p className="text-xs text-[#FFD700]/40 mt-1 font-display">
            scores from <code>eval_full.py</code> · time-tolerance ±{evalScores.tolerance}s
          </p>
        )}
      </header>

      <div className="space-y-8">
        {ordered.map((p) => {
          const pt = p.data?.position_timeline;
          if (!pt || !pt.fighter_timelines || Object.keys(pt.fighter_timelines).length === 0) {
            return (
              <div
                key={p.name}
                className="border border-red-500/40 p-4 text-red-400 text-sm font-mono"
              >
                <div className="font-bold mb-1">{p.name}</div>
                <div>no <code>position_timeline.fighter_timelines</code> — chart cannot render</div>
              </div>
            );
          }

          const isGT = p.name === REF_NAME;
          const baseFighter = dominantAttacker(p.data) || Object.keys(pt.fighter_timelines)[0];
          const sc = scoreByName[p.name];
          const composite = sc?.composite_score;
          const subs = sc?.subs?.f1;
          const typ = sc?.subs_with_type?.f1;
          const act = sc?.subs_with_actor?.f1;
          const sw = sc?.sweeps?.f1;
          const pos = sc?.positions?.tier_pct;

          return (
            <section
              key={p.name}
              className={`border ${isGT ? 'border-[#00ff88] ring-2 ring-[#00ff88]/40' : 'border-[#FFD700]/30'}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-3 lg:px-4 py-2 bg-black border-b border-[#FFD700]/20">
                <div className="flex items-baseline gap-3">
                  <span
                    className={`text-lg lg:text-xl font-display ${
                      isGT ? 'text-[#00ff88]' : 'text-[#FFD700]'
                    }`}
                  >
                    {isGT ? 'GROUND TRUTH' : p.name}
                  </span>
                  <span className="text-xs text-white/50 font-mono">
                    base fighter: {baseFighter}
                  </span>
                </div>
                {composite !== undefined && (
                  <div className="text-xs lg:text-sm font-mono flex flex-wrap gap-x-3 gap-y-1">
                    <span className="text-[#FFD700]">
                      comp <span className="font-bold">{composite.toFixed(3)}</span>
                    </span>
                    <span className="text-white/70">sub {subs?.toFixed(2)}</span>
                    <span className="text-white/70">typ {typ?.toFixed(2)}</span>
                    <span className="text-white/70">act {act?.toFixed(2)}</span>
                    <span className="text-white/70">sw {sw?.toFixed(2)}</span>
                    <span className="text-white/70">pos {pos?.toFixed(2)}</span>
                  </div>
                )}
              </div>
              <PositionTimeline
                data={pt}
                currentTime={currentTime}
                onSeek={setCurrentTime}
                selectedFighterId={baseFighter}
                events={p.data?.events || []}
              />
            </section>
          );
        })}
      </div>

      <footer className="mt-10 text-xs text-white/40 font-mono">
        <div>OUTPUTS_DIR: bjj-ai-testing/videos/{videoName}/outputs</div>
        <div>regenerate scores: <code>python bjj-ai-testing/eval_full.py</code></div>
        <div>regenerate GT: <code>python bjj-ai-testing/build_ground_truth_analysis.py</code></div>
      </footer>
    </div>
  );
}
