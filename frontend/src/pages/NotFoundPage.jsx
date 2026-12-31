import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-canvas dark:bg-[#210F19]">
      <div className="w-16 h-16 rounded-2xl bg-mint text-emerald-600 flex items-center justify-center mb-5">
        <Compass size={32} />
      </div>
      <div className="text-xs font-bold uppercase tracking-widest text-emerald-600 mb-1">404 Error</div>
      <h1 className="font-display text-3xl font-extrabold text-ink dark:text-white">Page not found</h1>
      <p className="text-sm text-muted max-w-sm mt-2">
        The page you’re looking for doesn’t exist or may have been moved.
      </p>
      <Link to="/dashboard" className="pw-btn-primary mt-6">
        Return to Dashboard
      </Link>
    </div>
  );
}
