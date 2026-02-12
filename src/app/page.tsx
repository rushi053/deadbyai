'use client';

import { useState, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const TOMBSTONE_JOBS = [
  'Telemarketer', 'Data Entry Clerk', 'Cashier', 'Travel Agent',
  'Taxi Dispatcher', 'Film Projectionist', 'Switchboard Operator',
  'Typist', 'Bookkeeper', 'Assembly Line Worker'
];

function FloatingTombstones() {
  const [tombstones, setTombstones] = useState<Array<{job: string; left: number; delay: number; duration: number; opacity: number}>>([]);
  
  useEffect(() => {
    setTombstones(
      TOMBSTONE_JOBS.map((job) => ({
        job,
        left: Math.random() * 90 + 5,
        delay: Math.random() * 20,
        duration: 15 + Math.random() * 20,
        opacity: 0.03 + Math.random() * 0.04,
      }))
    );
  }, []);

  if (tombstones.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
      {tombstones.map((t, i) => (
        <div
          key={i}
          className="absolute tombstone-float font-mono text-white whitespace-nowrap"
          style={{
            left: `${t.left}%`,
            bottom: '-60px',
            animationDelay: `${t.delay}s`,
            animationDuration: `${t.duration}s`,
            opacity: t.opacity,
            fontSize: '13px',
          }}
        >
          🪦 {t.job}
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const [jobTitle, setJobTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!jobTitle.trim()) return;
    setLoading(true);
    setError('');

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 30000);

      const response = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobTitle: jobTitle.trim() }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        let msg = 'Something went wrong.';
        try { const err = await response.json(); msg = err.error || msg; } catch {}
        setError(msg);
        setLoading(false);
        return;
      }

      const data = await response.json();
      const encodedData = btoa(unescape(encodeURIComponent(JSON.stringify(data))));
      router.push(`/result?data=${encodedData}`);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        setError('Request timed out. Please try again.');
      } else {
        setError('Something went wrong. Please try again.');
      }
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative grid-bg" style={{ padding: 'clamp(60px, 12vh, 120px) 32px clamp(40px, 6vh, 80px)' }}>
      <FloatingTombstones />

      {/* Ambient glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-gradient-to-br from-red-500/[0.06] via-orange-500/[0.04] to-transparent rounded-full blur-[150px] pointer-events-none float" />
      <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-gradient-to-tl from-red-900/[0.03] to-transparent rounded-full blur-[100px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md sm:max-w-xl mx-auto">
        {/* Logo & Title */}
        <div className="text-center mb-10 sm:mb-16 fade-up">
          <div className="inline-flex items-center gap-2 mb-6 sm:mb-8">
            <span className="text-2xl sm:text-3xl">💀</span>
            <span className="badge badge-danger text-xs sm:text-sm">AI Job Predictor</span>
          </div>

          <h1 className="font-display text-5xl sm:text-7xl md:text-8xl font-bold tracking-tighter" style={{ marginBottom: 'clamp(16px, 4vw, 24px)' }}>
            <span className="gradient-text">Dead</span>
            <span className="text-white">By.ai</span>
          </h1>

          <p className="text-[var(--text-secondary)] text-base sm:text-xl leading-relaxed max-w-md mx-auto" style={{ marginBottom: '12px' }}>
            Find out exactly when AI takes your job.
          </p>
          <p className="text-[var(--text-muted)] text-sm sm:text-lg">
            Brutally honest. Darkly funny. Probably accurate.
          </p>
        </div>

        {/* Divider */}
        <div className="glow-line fade-up" style={{ animationDelay: '0.1s', marginBottom: 'clamp(24px, 5vw, 48px)' }} />

        {/* Form */}
        <form onSubmit={handleSubmit} className="fade-up" style={{ animationDelay: '0.15s' }}>
          <input
            type="text"
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Enter your job title..."
            className="input-clean"
            disabled={loading}
            required
            autoFocus
          />

          <div style={{ height: '24px' }} />

          <button
            type="submit"
            disabled={loading || !jobTitle.trim()}
            className="btn-primary"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-3">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Calculating your doom...
              </span>
            ) : (
              'See My Expiration Date →'
            )}
          </button>

          {error && (
            <p className="text-red-400 text-sm text-center" style={{ marginTop: '16px' }}>{error}</p>
          )}
        </form>

        {/* Social proof */}
        <div style={{ marginTop: '48px' }} className="text-center fade-up" >
          <p className="text-[var(--text-muted)] text-sm tracking-wide">
            <span className="text-[var(--text-secondary)] font-medium">2,847</span> careers already pronounced dead
          </p>
        </div>

        {/* Tombstone ticker */}
        <div style={{ marginTop: '40px' }} className="fade-up overflow-hidden">
          <div className="ticker-track">
            <div className="ticker-content">
              {[...TOMBSTONE_JOBS, ...TOMBSTONE_JOBS].map((job, i) => (
                <span key={i} className="inline-flex items-center gap-2 text-[var(--text-muted)] text-xs font-mono" style={{ marginLeft: '24px', marginRight: '24px' }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500/40 shrink-0" />
                  {job} — REPLACED
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Methodology - tongue in cheek */}
        <div className="fade-up" style={{ marginTop: '32px' }}>
          <div style={{ padding: '0 4px' }}>
            <p className="text-[var(--text-muted)] text-xs uppercase tracking-widest font-medium text-center" style={{ marginBottom: '16px' }}>
              🔬 Our &quot;Methodology&quot;
            </p>
            <div className="text-[var(--text-muted)] text-xs sm:text-sm leading-loose font-mono" style={{ opacity: 0.5 }}>
              <p>→ 147 proprietary AI models running in parallel</p>
              <p>→ Real-time 𝕏 sentiment analysis of your boss&apos;s tweets</p>
              <p>→ LinkedIn recruiter panic index (updated hourly)</p>
              <p>→ GitHub Copilot&apos;s internal confidence score (leaked)</p>
              <p>→ One guy who just &quot;has a feeling about these things&quot;</p>
            </div>
            <p className="text-[var(--text-muted)] text-xs text-center" style={{ marginTop: '12px', opacity: 0.3 }}>
              accuracy: somewhere between a horoscope and a fortune cookie 🥠
            </p>
          </div>
        </div>

        {/* Footer with brand hints */}
        <div style={{ marginTop: '80px', paddingTop: '32px' }} className="border-t border-[var(--border)] text-center fade-up">
          <div className="flex items-center justify-center gap-6 text-sm">
            <a
              href="https://x.com/rushirajjj"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-muted)] hover:text-white transition-colors"
            >
              𝕏 @rushirajjj
            </a>
            <span className="text-[var(--text-muted)] opacity-30">·</span>
            <a
              href="https://rushiraj.me"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--text-muted)] hover:text-white transition-colors"
            >
              rushiraj.me
            </a>
          </div>
          <p className="text-[var(--text-muted)] opacity-40 text-xs" style={{ marginTop: '16px' }}>
            A &quot;build something fun every day&quot; experiment 🛠️
          </p>
        </div>
      </div>
    </main>
  );
}
