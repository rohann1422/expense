import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useCurrency } from '../hooks/useCurrency.js';

export function IncomeExpenseBarChart({ data = [], height = 280 }) {
  const { format, formatCompact } = useCurrency();

  if (!data.length) {
    return (
      <div className="flex items-center justify-center text-sm text-muted" style={{ height }}>
        No income or expense history yet.
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 12, left: -8, bottom: 0 }} barGap={6}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(135,146,162,0.18)" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8792A2' }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fontSize: 11, fill: '#8792A2' }} axisLine={false} tickLine={false} tickFormatter={formatCompact} />
        <Tooltip
          contentStyle={{
            backgroundColor: '#14213D',
            border: 'none',
            borderRadius: '12px',
            color: '#fff',
            fontSize: '12px',
          }}
          itemStyle={{ color: '#fff' }}
          formatter={(value, name) => [format(value), name === 'income' ? 'Income' : name === 'expense' ? 'Expenses' : 'Savings']}
        />
        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
        <Bar dataKey="income" name="Income" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={32} />
        <Bar dataKey="expense" name="Expenses" fill="#14213D" radius={[6, 6, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ResponsiveContainer>
  );
}
