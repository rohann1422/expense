import { describe, it, expect } from 'vitest';
import { formatMoney, formatCompactMoney, toInputDate } from '../utils/format.js';

describe('Currency & Date Formatting', () => {
  it('formats Indian Rupee correctly', () => {
    expect(formatMoney(30000, 'INR')).toContain('30,000');
    expect(formatMoney(19000, 'INR')).toContain('₹');
    expect(formatCompactMoney(150000, 'INR')).toBe('₹1.5L');
  });

  it('formats input dates consistently', () => {
    expect(toInputDate('2026-12-30T10:00:00Z')).toBe('2026-12-30');
  });
});
