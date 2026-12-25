'use client';

import type { PatientOutcomeDetail } from '@upllyft-b2b/types';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DOMAIN_COLORS, DOMAIN_LABELS } from './patient-tabs';

/** Screening scores by domain over time (the platform's LineChart on the Outcomes tab). */
export function ScreeningChart({
  scores,
}: {
  scores: PatientOutcomeDetail['screeningScores'];
}) {
  const domains = Array.from(
    new Set(
      scores.flatMap((s) =>
        Object.keys(s.domains ?? {}).map((d) => d.toLowerCase()),
      ),
    ),
  );
  const data = scores.map((s) => ({
    date: new Date(s.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
    overall: s.overallScore,
    ...Object.fromEntries(
      Object.entries(s.domains ?? {}).map(([d, v]) => [d.toLowerCase(), v]),
    ),
  }));
  return (
    <div className="h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 8, right: 16, bottom: 0, left: -16 }}
        >
          <CartesianGrid stroke="#f3f4f6" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: '1px solid #f3f4f6',
              fontSize: 12,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {domains.map((d) => (
            <Line
              key={d}
              type="monotone"
              dataKey={d}
              name={DOMAIN_LABELS[d] ?? d}
              stroke={DOMAIN_COLORS[d] ?? '#6b7280'}
              strokeWidth={2}
              dot={{ r: 3 }}
            />
          ))}
          <Line
            type="monotone"
            dataKey="overall"
            name="Overall"
            stroke="#111827"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={{ r: 3 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
