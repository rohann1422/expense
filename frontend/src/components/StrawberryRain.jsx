import React from 'react';

const BERRIES = [
  { left: '3%', size: 28, duration: 13, delay: -2, drift: '18px', spin: '110deg' },
  { left: '9%', size: 20, duration: 17, delay: -11, drift: '-24px', spin: '-95deg' },
  { left: '15%', size: 34, duration: 15, delay: -7, drift: '32px', spin: '130deg' },
  { left: '21%', size: 23, duration: 19, delay: -16, drift: '-16px', spin: '-125deg' },
  { left: '27%', size: 30, duration: 12, delay: -5, drift: '26px', spin: '90deg' },
  { left: '33%', size: 18, duration: 18, delay: -13, drift: '-30px', spin: '-105deg' },
  { left: '39%', size: 27, duration: 14, delay: -8, drift: '20px', spin: '145deg' },
  { left: '45%', size: 21, duration: 20, delay: -18, drift: '-22px', spin: '-110deg' },
  { left: '51%', size: 32, duration: 16, delay: -10, drift: '28px', spin: '120deg' },
  { left: '57%', size: 19, duration: 13, delay: -3, drift: '-18px', spin: '-90deg' },
  { left: '63%', size: 29, duration: 18, delay: -15, drift: '24px', spin: '135deg' },
  { left: '69%', size: 22, duration: 15, delay: -6, drift: '-26px', spin: '-115deg' },
  { left: '75%', size: 35, duration: 20, delay: -17, drift: '16px', spin: '105deg' },
  { left: '81%', size: 24, duration: 14, delay: -9, drift: '-20px', spin: '-130deg' },
  { left: '87%', size: 31, duration: 17, delay: -12, drift: '30px', spin: '100deg' },
  { left: '93%', size: 20, duration: 12, delay: -4, drift: '-28px', spin: '-140deg' },
  { left: '97%', size: 26, duration: 19, delay: -14, drift: '18px', spin: '125deg' },
];

function Strawberry({ size }) {
  return (
    <svg viewBox="0 0 48 52" width={size} height={size * 1.08} aria-hidden="true">
      <path d="M24 13C15 7 7 10 6 17C5 27 15 42 24 49C33 42 43 27 42 17C41 10 33 7 24 13Z" fill="#EF4444" />
      <path d="M24 13C18 5 13 4 10 8C15 9 18 13 24 13Z" fill="#22C55E" />
      <path d="M24 13C30 5 35 4 38 8C33 9 30 13 24 13Z" fill="#16A34A" />
      <path d="M24 13C20 7 20 3 24 1C28 3 28 7 24 13Z" fill="#4ADE80" />
      <path d="M24 13C17 9 12 11 10 14C15 14 19 16 24 13Z" fill="#15803D" />
      <path d="M24 13C31 9 36 11 38 14C33 14 29 16 24 13Z" fill="#15803D" />
      <g fill="#FDE68A">
        <ellipse cx="16" cy="21" rx="1.4" ry="2" />
        <ellipse cx="25" cy="19" rx="1.4" ry="2" />
        <ellipse cx="34" cy="22" rx="1.4" ry="2" />
        <ellipse cx="13" cy="29" rx="1.4" ry="2" />
        <ellipse cx="23" cy="28" rx="1.4" ry="2" />
        <ellipse cx="34" cy="30" rx="1.4" ry="2" />
        <ellipse cx="18" cy="37" rx="1.4" ry="2" />
        <ellipse cx="29" cy="38" rx="1.4" ry="2" />
      </g>
    </svg>
  );
}

export function StrawberryRain() {
  return (
    <div className="strawberry-rain" aria-hidden="true">
      {BERRIES.map((berry, index) => (
        <span
          key={index}
          className="strawberry"
          style={{
            left: berry.left,
            animationDuration: `${berry.duration}s`,
            animationDelay: `${berry.delay}s`,
            '--strawberry-drift': berry.drift,
            '--strawberry-spin': berry.spin,
          }}
        >
          <Strawberry size={berry.size} />
        </span>
      ))}
    </div>
  );
}
