import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useCurrency } from '../hooks/useCurrency.js';

export function SpendingTrendChart({ data = [], showPrevious = true, height = 270 }) {
  const { format, formatCompact } = useCurrency();

  if (!data.length) {
    return (
      <div className="flex items-center justify-center text-sm text-muted" style={{ height }}>
        No spending trend data available for this period.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
        <defs>
          <linearGradient id="pwEmeraldFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
            <stop offset="95%" stopColor="#10B981" stopOpacity={0.01} />
          </linearGradient>
          <linearGradient id="pwPrevFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#8792A2" stopOpacity={0.14} />
            <stop offset="95%" stopColor="#8792A2" stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(135,146,162,0.18)" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#8792A2' }}
          axisLine={false}
          tickLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={{ fontSize: 11, fill: '#8792A2' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={formatCompact}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#14213D',
            border: 'none',
            borderRadius: '12px',
            color: '#fff',
            fontSize: '12px',
            boxShadow: '0 8px 24px rgba(0,0,0,0.2)',
          }}
          itemStyle={{ color: '#fff' }}
          formatter={(value, name) => [
            format(value),
            name === 'current' ? 'This Period' : 'Previous Period',
          ]}
        />
        {showPrevious && (
          <Area
            type="monotone"
            dataKey="previous"
            stroke="#8792A2"
            strokeWidth={1.8}
            strokeDasharray="4 4"
            fill="url(#pwPrevFill)"
          />
        )}
        <Area
          type="monotone"
          dataKey="current"
          stroke="#10B981"
          strokeWidth={2.5}
          fill="url(#pwEmeraldFill)"
          activeDot={{ r: 5, fill: '#10B981', stroke: '#fff', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
