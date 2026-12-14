// Weight chart drawn with plain SVG: weigh-in dots, 7-day trend line,
// dashed "on pace" line, and the goal line.
import { daysBetween, trendLine, type WeighIn } from "@/lib/progress";
import { addDays, formatDay } from "@/lib/dates";

const W = 600;
const H = 260;
const PAD = { top: 16, right: 16, bottom: 28, left: 44 };

export default function WeightChart({ weighIns, pace, goal, today }: {
  weighIns: WeighIn[]; pace: number; goal: number; today: string;
}) {
  if (weighIns.length < 2) {
    return <p className="muted">Log at least 2 weigh-ins to see your chart.</p>;
  }

  const first = weighIns[0];
  const lastDate = weighIns[weighIns.length - 1].date > today ? weighIns[weighIns.length - 1].date : today;
  const totalDays = Math.max(1, daysBetween(first.date, lastDate));
  const paceEnd = first.weight + (pace / 7) * totalDays;
  const trend = trendLine(weighIns);

  // Only stretch the chart to the goal when it's close; otherwise show "Goal ↑" at the top.
  const dataMax = Math.max(...weighIns.map((w) => w.weight), paceEnd);
  const goalInView = goal <= dataMax + 4;
  const values = [...weighIns.map((w) => w.weight), paceEnd, ...(goalInView ? [goal] : [])];
  const minY = Math.floor(Math.min(...values) - 1);
  const maxY = Math.ceil(Math.max(...values) + 1);

  const x = (date: string) => PAD.left + (daysBetween(first.date, date) / totalDays) * (W - PAD.left - PAD.right);
  const y = (lb: number) => PAD.top + ((maxY - lb) / (maxY - minY)) * (H - PAD.top - PAD.bottom);

  const step = Math.max(1, Math.ceil((maxY - minY) / 5));
  const ticks: number[] = [];
  for (let v = minY; v <= maxY; v += step) ticks.push(v);

  const trendPath = trend.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.weight).toFixed(1)}`).join(" ");
  const midDate = addDays(first.date, Math.round(totalDays / 2));

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Weight from ${first.weight} lb to ${weighIns[weighIns.length - 1].weight} lb`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="axis">{t}</text>
          </g>
        ))}
        {[first.date, midDate, lastDate].map((d, i) => (
          <text key={d} x={x(d)} y={H - 8} textAnchor={i === 0 ? "start" : i === 2 ? "end" : "middle"} className="axis">
            {formatDay(d, today)}
          </text>
        ))}

        {goalInView ? (
          <>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} className="goal-line" />
            <text x={W - PAD.right} y={y(goal) - 6} textAnchor="end" className="goal-label">Goal {goal} lb</text>
          </>
        ) : (
          <text x={W - PAD.right} y={PAD.top + 4} textAnchor="end" className="goal-label">Goal {goal} lb ↑</text>
        )}

        <line x1={x(first.date)} y1={y(first.weight)} x2={x(lastDate)} y2={y(paceEnd)} className="pace-line" />

        {weighIns.map((w) => (
          <circle key={w.id} cx={x(w.date)} cy={y(w.weight)} r={3.5} className="dot">
            <title>{`${w.date}: ${w.weight} lb`}</title>
          </circle>
        ))}
        <path d={trendPath} className="trend-line" />
      </svg>
      <figcaption className="legend small">
        <span><i className="key dot-key" /> Weigh-ins</span>
        <span><i className="key trend-key" /> 7-day average</span>
        <span><i className="key pace-key" /> On pace ({pace} lb/week)</span>
      </figcaption>
    </figure>
  );
}
