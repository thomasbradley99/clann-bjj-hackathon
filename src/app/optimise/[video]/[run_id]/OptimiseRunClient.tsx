'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import PositionTimeline from '@/components/PositionTimeline';

export interface GenScores {
  [metric: string]: number;
}

export interface Generation {
  gen: number;
  status: 'baseline' | 'accepted' | 'rejected' | 'error';
  fitness: number;
  scores: GenScores;
  weakest_metric: string | null;
  mutation_summary: string | null;
  result_dir: string;
  elapsed_s?: number;
}

export interface Trajectory {
  run_id: string;
  video: string;
  model: string;
  started_at: string;
  finished_at: string | null;
  ground_truth_pipeline: string | null;
  baseline_fitness: number;
  current_best_fitness: number;
  current_best_gen: number;
  metrics: string[];
  generations: Generation[];
}

export interface GenWithResult extends Generation {
  result: any | null;
  prompt: string | null;
  promptDiff: string | null;
  mutationRationale: string | null;
}

interface Props {
  trajectory: Trajectory;
  generations: GenWithResult[];
  groundTruthResult: any | null;
}

const STATUS_COLOR: Record<Generation['status'], string> = {
  baseline: 'text-white',
  accepted: 'text-[#00ff88]',
  rejected: 'text-white/40',
  error: 'text-red-400',
};

const STATUS_BG: Record<Generation['status'], string> = {
  baseline: 'bg-white/5',
  accepted: 'bg-[#00ff88]/5',
  rejected: 'bg-transparent',
  error: 'bg-red-500/10',
};

function dominantAttacker(data: any): string {
  const counts: Record<string, number> = {};
  for (const ev of data?.events || []) {
    const a = ev?.attacker;
    if (typeof a === 'string' && a && a !== 'BOTH') counts[a] = (counts[a] || 0) + 1;
  }
  let best = '';
  let bestN = -1;
  for (const [k, v] of Object.entries(counts)) {
    if (v > bestN) {
      best = k;
      bestN = v;
    }
  }
  return best;
}

// ----------------------------------------------------------------------------
// Fitness chart — minimal hand-rolled SVG, no chart-lib dependency.
// X axis = generation index. Two series:
//   - per-gen fitness (dot per gen, color by status)
//   - best-so-far line (monotonically increasing)
// ----------------------------------------------------------------------------

function FitnessChart({ generations }: { generations: Generation[] }) {
  if (generations.length === 0) return null;

  const W = 900;
  const H = 240;
  const PAD_L = 48;
  const PAD_R = 24;
  const PAD_T = 16;
  const PAD_B = 32;
  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;

  const xs = generations.map((g) => g.gen);
  const fs = generations.map((g) => g.fitness);
  const xMin = Math.min(...xs);
  const xMax = Math.max(...xs);
  const yMin = 0;
  const yMax = 1; // composite F1 is 0..1

  const px = (g: number) =>
    PAD_L + (xMax === xMin ? innerW / 2 : ((g - xMin) / (xMax - xMin)) * innerW);
  const py = (f: number) => PAD_T + innerH - ((f - yMin) / (yMax - yMin)) * innerH;

  // best-so-far (monotone)
  let best = -Infinity;
  const bestSoFar = generations.map((g) => {
    if (g.fitness > best) best = g.fitness;
    return best;
  });

  // build the best-so-far step-line path
  let bestPath = '';
  generations.forEach((g, i) => {
    const x = px(g.gen);
    const y = py(bestSoFar[i]);
    if (i === 0) bestPath += `M ${x} ${y}`;
    else {
      const xPrev = px(generations[i - 1].gen);
      bestPath += ` L ${xPrev} ${y} L ${x} ${y}`;
    }
  });

  // y-axis ticks every 0.2
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8, 1.0];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
      {/* horizontal grid */}
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={PAD_L} x2={W - PAD_R} y1={py(t)} y2={py(t)} stroke="#FFD700" strokeOpacity={0.08} />
          <text x={PAD_L - 8} y={py(t) + 4} textAnchor="end" fontSize="10" fill="#ffffff80" fontFamily="monospace">
            {t.toFixed(1)}
          </text>
        </g>
      ))}
      {/* x-axis labels */}
      {generations.map((g) => (
        <text
          key={g.gen}
          x={px(g.gen)}
          y={H - 12}
          textAnchor="middle"
          fontSize="10"
          fill="#ffffff60"
          fontFamily="monospace"
        >
          {g.gen}
        </text>
      ))}
      {/* per-gen fitness vertical drop lines */}
      {generations.map((g) => (
        <line
          key={`drop-${g.gen}`}
          x1={px(g.gen)}
          x2={px(g.gen)}
          y1={py(0)}
          y2={py(g.fitness)}
          stroke={g.status === 'accepted' ? '#00ff88' : g.status === 'rejected' ? '#ffffff30' : '#FFD700'}
          strokeWidth={1}
        />
      ))}
      {/* best-so-far envelope */}
      <path d={bestPath} stroke="#FFD700" strokeWidth={2} fill="none" />
      {/* per-gen dots on top */}
      {generations.map((g) => (
        <circle
          key={`dot-${g.gen}`}
          cx={px(g.gen)}
          cy={py(g.fitness)}
          r={g.status === 'accepted' ? 5 : 3}
          fill={
            g.status === 'accepted'
              ? '#00ff88'
              : g.status === 'rejected'
                ? '#ffffff80'
                : g.status === 'error'
                  ? '#ff4444'
                  : '#FFD700'
          }
          stroke="#000"
          strokeWidth={1}
        >
          <title>
            gen {g.gen} · {g.status} · fitness {g.fitness.toFixed(3)}
            {g.mutation_summary ? `\n${g.mutation_summary}` : ''}
          </title>
        </circle>
      ))}
      {/* axis labels */}
      <text x={PAD_L - 36} y={PAD_T + innerH / 2} fontSize="10" fill="#ffffff60" fontFamily="monospace" transform={`rotate(-90 ${PAD_L - 36} ${PAD_T + innerH / 2})`}>
        composite F1
      </text>
      <text x={PAD_L + innerW / 2} y={H - 2} textAnchor="middle" fontSize="10" fill="#ffffff60" fontFamily="monospace">
        generation
      </text>
    </svg>
  );
}

// ----------------------------------------------------------------------------
// Position-timeline row — wraps the production component with header chrome.
// ----------------------------------------------------------------------------

function TimelineRow({
  label,
  result,
  highlight,
  scores,
}: {
  label: string;
  result: any | null;
  highlight: 'gt' | 'baseline' | 'best' | null;
  scores?: GenScores;
}) {
  const pt = result?.position_timeline;
  const hasTL = pt && pt.fighter_timelines && Object.keys(pt.fighter_timelines).length > 0;
  const baseFighter =
    (hasTL && (dominantAttacker(result) || Object.keys(pt.fighter_timelines)[0])) || '';

  const borderClass =
    highlight === 'gt'
      ? 'border-[#00ff88] ring-2 ring-[#00ff88]/40'
      : highlight === 'best'
        ? 'border-[#FFD700] ring-2 ring-[#FFD700]/40'
        : highlight === 'baseline'
          ? 'border-white/40'
          : 'border-[#FFD700]/30';

  const labelColor =
    highlight === 'gt' ? 'text-[#00ff88]' : highlight === 'best' ? 'text-[#FFD700]' : 'text-white';

  return (
    <section className={`border ${borderClass}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-3 lg:px-4 py-2 bg-black border-b border-[#FFD700]/20">
        <div className="flex items-baseline gap-3">
          <span className={`text-lg lg:text-xl font-display ${labelColor}`}>{label}</span>
          {hasTL && (
            <span className="text-xs text-white/50 font-mono">base fighter: {baseFighter}</span>
          )}
        </div>
        {scores && (
          <div className="text-xs lg:text-sm font-mono flex flex-wrap gap-x-3 gap-y-1">
            {Object.entries(scores).map(([k, v]) => (
              <span key={k} className="text-white/70">
                {k.replace(/_f1$/, '').replace(/_/g, ' ')} <span className="text-white">{v.toFixed(2)}</span>
              </span>
            ))}
          </div>
        )}
      </div>
      {hasTL ? (
        <PositionTimeline
          data={pt}
          currentTime={0}
          onSeek={() => {}}
          selectedFighterId={baseFighter}
          events={result?.events || []}
        />
      ) : (
        <div className="p-4 text-red-400 text-sm font-mono">
          no <code>position_timeline.fighter_timelines</code> — chart cannot render
        </div>
      )}
    </section>
  );
}

// ----------------------------------------------------------------------------
// Generations table.
// ----------------------------------------------------------------------------

function GenerationsTable({
  generations,
  metrics,
}: {
  generations: GenWithResult[];
  metrics: string[];
}) {
  const [expanded, setExpanded] = useState<number | null>(null);

  return (
    <div className="font-mono text-xs">
      <div className="grid grid-cols-[60px_120px_80px_minmax(160px,1fr)_repeat(var(--m),60px)] gap-x-2 px-2 py-2 border-b border-[#FFD700]/30 text-[#FFD700]/70"
        style={{ ['--m' as any]: metrics.length }}>
        <span>gen</span>
        <span>status</span>
        <span>fitness</span>
        <span>mutation</span>
        {metrics.map((m) => (
          <span key={m} title={m} className="text-[10px] truncate">
            {m.replace(/_f1$/, '').replace(/_/g, ' ').slice(0, 8)}
          </span>
        ))}
      </div>
      {generations.map((g) => {
        const isOpen = expanded === g.gen;
        return (
          <div key={g.gen} className={`border-b border-white/10 ${STATUS_BG[g.status]}`}>
            <button
              type="button"
              onClick={() => setExpanded(isOpen ? null : g.gen)}
              className="w-full grid grid-cols-[60px_120px_80px_minmax(160px,1fr)_repeat(var(--m),60px)] gap-x-2 px-2 py-2 text-left hover:bg-white/5"
              style={{ ['--m' as any]: metrics.length }}
            >
              <span className="text-white/80">{g.gen}</span>
              <span className={STATUS_COLOR[g.status]}>{g.status}</span>
              <span className="text-white">{g.fitness.toFixed(3)}</span>
              <span className="text-white/70 truncate">
                {g.mutation_summary || (g.status === 'baseline' ? '— starting prompt —' : '')}
                {g.weakest_metric && (
                  <span className="text-white/40 ml-2">
                    [target: {g.weakest_metric.replace(/_f1$/, '')}]
                  </span>
                )}
              </span>
              {metrics.map((m) => (
                <span key={m} className="text-white/60">
                  {g.scores[m] !== undefined ? g.scores[m].toFixed(2) : '·'}
                </span>
              ))}
            </button>
            {isOpen && (
              <div className="px-3 pb-3 space-y-3 text-white/80">
                {g.mutationRationale && (
                  <div>
                    <div className="text-[#FFD700]/80 mb-1">mutation_rationale.txt</div>
                    <pre className="whitespace-pre-wrap bg-white/5 p-2 border border-white/10">
                      {g.mutationRationale}
                    </pre>
                  </div>
                )}
                {g.promptDiff && (
                  <div>
                    <div className="text-[#FFD700]/80 mb-1">prompt_diff_from_parent.txt</div>
                    <pre className="whitespace-pre-wrap bg-white/5 p-2 border border-white/10 text-[11px] leading-snug">
                      {g.promptDiff}
                    </pre>
                  </div>
                )}
                {!g.mutationRationale && !g.promptDiff && (
                  <div className="text-white/40 italic">
                    no <code>mutation_rationale.txt</code> or <code>prompt_diff_from_parent.txt</code> in{' '}
                    <code>{g.result_dir}/</code>
                  </div>
                )}
                {g.result && (
                  <TimelineRow
                    label={`gen ${g.gen} · ${g.status}`}
                    result={g.result}
                    highlight={null}
                    scores={g.scores}
                  />
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Main page.
// ----------------------------------------------------------------------------

export default function OptimiseRunClient({ trajectory, generations, groundTruthResult }: Props) {
  const baselineGen = useMemo(() => generations.find((g) => g.status === 'baseline') || generations[0], [generations]);
  const bestGen = useMemo(() => {
    const sorted = [...generations].sort((a, b) => b.fitness - a.fitness);
    return sorted[0];
  }, [generations]);

  const delta = trajectory.current_best_fitness - trajectory.baseline_fitness;
  const pctGain = trajectory.baseline_fitness > 0 ? (delta / trajectory.baseline_fitness) * 100 : 0;
  const accepted = generations.filter((g) => g.status === 'accepted').length;
  const rejected = generations.filter((g) => g.status === 'rejected').length;

  return (
    <div className="min-h-screen bg-black text-white p-4 lg:p-8">
      <header className="mb-6">
        <Link href="/optimise" className="text-xs text-[#FFD700]/60 hover:text-[#FFD700] font-mono">
          ← all runs
        </Link>
        <h1 className="text-3xl lg:text-4xl font-display text-[#FFD700] mt-2">
          OPTIMISER · {trajectory.run_id.toUpperCase()}
        </h1>
        <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm font-mono text-white/70">
          <span>
            video: <span className="text-white">{trajectory.video}</span>
          </span>
          <span>
            model: <span className="text-white">{trajectory.model}</span>
          </span>
          <span>
            started: <span className="text-white">{trajectory.started_at}</span>
          </span>
          {trajectory.finished_at ? (
            <span>
              finished: <span className="text-white">{trajectory.finished_at}</span>
            </span>
          ) : (
            <span className="text-[#00ff88] animate-pulse">● still running</span>
          )}
        </div>
      </header>

      {/* Summary tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-8 font-mono">
        <div className="border border-white/30 p-3">
          <div className="text-xs text-white/50">baseline F1</div>
          <div className="text-2xl text-white">{trajectory.baseline_fitness.toFixed(3)}</div>
        </div>
        <div className="border border-[#FFD700] p-3 ring-2 ring-[#FFD700]/40">
          <div className="text-xs text-[#FFD700]/70">best F1</div>
          <div className="text-2xl text-[#FFD700]">{trajectory.current_best_fitness.toFixed(3)}</div>
          <div className="text-xs text-white/50">@ gen {trajectory.current_best_gen}</div>
        </div>
        <div className={`border p-3 ${delta > 0 ? 'border-[#00ff88]' : 'border-white/30'}`}>
          <div className="text-xs text-white/50">absolute Δ</div>
          <div className={`text-2xl ${delta > 0 ? 'text-[#00ff88]' : 'text-white/60'}`}>
            {delta >= 0 ? '+' : ''}
            {delta.toFixed(3)}
          </div>
          <div className="text-xs text-white/50">
            {pctGain >= 0 ? '+' : ''}
            {pctGain.toFixed(1)}% relative
          </div>
        </div>
        <div className="border border-white/30 p-3">
          <div className="text-xs text-white/50">generations</div>
          <div className="text-2xl text-white">{generations.length}</div>
          <div className="text-xs text-white/50">
            <span className="text-[#00ff88]">{accepted} acc</span> / <span className="text-white/40">{rejected} rej</span>
          </div>
        </div>
        <div className="border border-white/30 p-3">
          <div className="text-xs text-white/50">accept rate</div>
          <div className="text-2xl text-white">
            {generations.length > 0 ? ((accepted / generations.length) * 100).toFixed(0) : 0}%
          </div>
        </div>
      </div>

      {/* Fitness chart */}
      <section className="mb-10">
        <h2 className="text-xl font-display text-[#FFD700] mb-2">FITNESS · per generation</h2>
        <p className="text-xs text-white/50 font-mono mb-3">
          gold envelope = best-so-far · green dots = accepted · grey dots = rejected
        </p>
        <div className="border border-[#FFD700]/30 p-2 lg:p-4 bg-black">
          <FitnessChart generations={generations} />
        </div>
      </section>

      {/* Before / after timelines */}
      <section className="mb-10">
        <h2 className="text-xl font-display text-[#FFD700] mb-2">BEFORE · AFTER · GROUND TRUTH</h2>
        <p className="text-xs text-white/50 font-mono mb-3">
          all three rendered through the production <code>&lt;PositionTimeline&gt;</code> — the AI&apos;s
          line should snap closer to GT as the optimiser climbs.
        </p>
        <div className="space-y-4">
          {groundTruthResult && (
            <TimelineRow label="GROUND TRUTH" result={groundTruthResult} highlight="gt" />
          )}
          {baselineGen?.result && (
            <TimelineRow
              label={`gen ${baselineGen.gen} · BASELINE`}
              result={baselineGen.result}
              highlight="baseline"
              scores={baselineGen.scores}
            />
          )}
          {bestGen?.result && bestGen.gen !== baselineGen?.gen && (
            <TimelineRow
              label={`gen ${bestGen.gen} · CURRENT BEST`}
              result={bestGen.result}
              highlight="best"
              scores={bestGen.scores}
            />
          )}
        </div>
      </section>

      {/* Generations table */}
      <section>
        <h2 className="text-xl font-display text-[#FFD700] mb-2">GENERATIONS</h2>
        <p className="text-xs text-white/50 font-mono mb-3">click a row to see the mutation rationale, prompt diff, and per-gen position timeline</p>
        <div className="border border-[#FFD700]/30">
          <GenerationsTable generations={generations} metrics={trajectory.metrics} />
        </div>
      </section>

      <footer className="mt-10 text-xs text-white/40 font-mono">
        <div>
          run dir: bjj-ai-testing/videos/{trajectory.video}/optimiser_runs/{trajectory.run_id}
        </div>
        <div>
          schema: bjj-ai-testing/videos/ryan-thomas/optimiser_runs/README.md
        </div>
      </footer>
    </div>
  );
}
