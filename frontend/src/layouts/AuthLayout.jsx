import React from 'react';
import { ShieldCheck, Sparkles, TrendingUp, PiggyBank } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';

export function AuthLayout({ children }) {
  const highlights = [
    { icon: TrendingUp, title: 'Crystal-Clear Clarity', desc: 'Real-time income, expenses, budgets & savings rate.' },
    { icon: Sparkles, title: 'Smart Spending Insights', desc: 'Spot small leaks, delivery spikes & recurring bills.' },
    { icon: PiggyBank, title: 'Should I Buy This?', desc: 'Evaluate purchases against your budget before buying.' },
    { icon: ShieldCheck, title: 'Private & Isolated', desc: 'Integer-precision accounting with strict user isolation.' },
  ];

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-canvas dark:bg-[#210F19]">
      {/* Brand showcase panel */}
      <div className="hidden lg:flex lg:col-span-5 bg-navy text-white flex-col justify-between p-10 xl:p-12 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 -left-16 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <Logo light size="lg" />
          <p className="mt-3 text-emerald-300 text-sm font-medium">
            Spend Smarter. Save Better. Live Freely.
          </p>
        </div>

        <div className="relative z-10 space-y-6 my-8">
          <h1 className="font-display text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight">
            Your intelligent personal finance workspace.
          </h1>
          <div className="space-y-4">
            {highlights.map((h) => {
              const Icon = h.icon;
              return (
                <div key={h.title} className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-xl bg-white/10 text-emerald-400 flex items-center justify-center flex-shrink-0">
                    <Icon size={18} />
                  </div>
                  <div>
                    <div className="text-sm font-semibold">{h.title}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{h.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          © {new Date().getFullYear()} PennyWise. Built for smarter daily financial habits.
        </p>
      </div>

      {/* Form column */}
      <div className="lg:col-span-7 flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="lg:hidden mb-8 flex justify-center">
            <Logo size="lg" showTagline />
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
