import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import { useCurrency } from '../hooks/useCurrency.js';

export function CategoryDoughnutChart({ data = [], onSelectCategory }) {
  const { format } = useCurrency();

  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-muted">
        No expenses recorded in this period yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="totalMajor"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius="58%"
              outerRadius="86%"
              paddingAngle={2.5}
              onClick={(entry) => onSelectCategory?.(entry)}
              className={onSelectCategory ? 'cursor-pointer' : ''}
            >
              {data.map((entry, idx) => (
                <Cell key={entry.categoryId || idx} fill={entry.color || '#64748B'} stroke="none" />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#14213D',
                border: 'none',
                borderRadius: '10px',
                color: '#fff',
                fontSize: '12px',
              }}
              itemStyle={{ color: '#fff' }}
              formatter={(value, _name, props) => [
                `${format(value)} (${props.payload.percentage}%)`,
                props.payload.name,
              ]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {data.map((item) => (
          <button
            type="button"
            key={item.categoryId || item.name}
            onClick={() => onSelectCategory?.(item)}
            className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors text-left"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: item.color || '#64748B' }}
              />
              <span className="text-sm font-medium text-ink dark:text-slate-200 truncate">
                {item.name}
              </span>
            </div>
            <div className="text-right flex-shrink-0 tabular-nums">
              <div className="text-sm font-semibold text-ink dark:text-white">
                {format(item.totalMajor)}
              </div>
              <div className="text-[11px] text-muted">{item.percentage}%</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
