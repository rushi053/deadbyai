'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';

interface PredictionData {
  jobTitle: string;
  daysRemaining: number;
  confidenceScore: number;
  roast: string;
  replacedBy: string;
  survivalTip: string;
}

function ResultContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState<PredictionData | null>(null);
  const [countdown, setCountdown] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const encodedData = searchParams.get('data');
    if (!encodedData) { router.push('/'); return; }
    try {
      const decoded = JSON.parse(decodeURIComponent(escape(atob(encodedData))));
      setData(decoded);
      setMounted(true);
    } catch {
      router.push('/');
    }
  }, [searchParams, router]);

  useEffect(() => {
    if (!data) return;
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + data.daysRemaining);

    const interval = setInterval(() => {
      const now = new Date().getTime();
      const distance = targetDate.getTime() - now;
      setCountdown({
        days: Math.floor(distance / (1000 * 60 * 60 * 24)),
        hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
        minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
        seconds: Math.floor((distance % (1000 * 60)) / 1000),
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [data]);

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-2 border-[var(--orange)] border-t-transparent rounded-full" />
      </div>
    );
  }

  const shareText = `According to DeadBy.ai, AI will replace my job as "${data.jobTitle}" in ${data.daysRemaining} days 💀\n\nFind out yours:`;
  const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent('https://deadby.rushiraj.me')}`;

  const pad = (n: number) => n.toString().padStart(2, '0');

  return (
    <main className="min-h-screen flex flex-col items-center relative grid-bg" style={{ padding: 'clamp(40px, 8vw, 80px) 16px clamp(40px, 6vw, 60px)' }}>
      {/* Ambient glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-b from-red-500/[0.04] to-transparent rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full" style={{ maxWidth: '520px' }}>

        {/* Header */}
        <div className={`text-center ${mounted ? 'fade-up' : 'opacity-0'}`} style={{ marginBottom: '48px' }}>
          <Link href="/" className="inline-flex items-center gap-2 text-[var(--text-muted)] hover:text-[var(--text-secondary)] transition-colors text-sm" style={{ marginBottom: '24px', display: 'inline-flex' }}>
            ← Back to DeadBy.ai
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white" style={{ marginTop: '24px', marginBottom: '16px' }}>
            {data.jobTitle}
          </h1>
          <div className="inline-flex">
            <span className="badge badge-danger">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 pulse-soft" />
              {data.confidenceScore}% confidence
            </span>
          </div>
        </div>

        {/* Countdown Timer */}
        <div className={`card glow-red ${mounted ? 'fade-up' : 'opacity-0'}`} style={{ animationDelay: '0.1s', marginBottom: '32px', padding: '40px 24px 32px', overflow: 'hidden' }}>
          {data.daysRemaining === 0 ? (
            <>
              <p className="text-[var(--text-muted)] text-xs font-medium uppercase tracking-widest text-center" style={{ marginBottom: '24px' }}>Time Remaining</p>
              <div className="text-center">
                <p className="font-display text-4xl sm:text-5xl font-bold gradient-text" style={{ marginBottom: '12px' }}>ALREADY DEAD</p>
                <p className="text-[var(--text-muted)] text-sm">This job has been replaced. RIP. 🪦</p>
              </div>
            </>
          ) : (
            <>
              <p className="text-[var(--text-muted)] text-xs font-medium uppercase tracking-widest text-center" style={{ marginBottom: '32px' }}>Time Remaining</p>
              
              <div className="flex items-start justify-center" style={{ gap: '8px' }}>
                <div className="text-center" style={{ minWidth: '60px' }}>
                  <div className="timer-digit-sm">{countdown.days}</div>
                  <div className="timer-label">Days</div>
                </div>
                <span className="timer-separator-sm">:</span>
                <div className="text-center" style={{ minWidth: '60px' }}>
                  <div className="timer-digit-sm">{pad(countdown.hours)}</div>
                  <div className="timer-label">Hours</div>
                </div>
                <span className="timer-separator-sm">:</span>
                <div className="text-center" style={{ minWidth: '60px' }}>
                  <div className="timer-digit-sm">{pad(countdown.minutes)}</div>
                  <div className="timer-label">Min</div>
                </div>
                <span className="timer-separator-sm">:</span>
                <div className="text-center" style={{ minWidth: '60px' }}>
                  <div className="timer-digit-sm tick">{pad(countdown.seconds)}</div>
                  <div className="timer-label">Sec</div>
                </div>
              </div>
            </>
          )}

          {/* Progress bar */}
          <div style={{ marginTop: '32px', paddingTop: '24px', borderTop: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between" style={{ marginBottom: '10px' }}>
              <span className="text-xs text-[var(--text-muted)] uppercase tracking-wider">Replacement Progress</span>
              <span className="text-sm font-mono font-semibold gradient-text-subtle">{data.daysRemaining === 0 ? '100' : data.confidenceScore}%</span>
            </div>
            <div className="w-full bg-white/[0.03] rounded-full h-1.5 overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-[var(--danger)] to-[var(--orange)] rounded-full bar-fill"
                style={{ width: `${data.daysRemaining === 0 ? 100 : data.confidenceScore}%` }}
              />
            </div>
          </div>
        </div>

        {/* The Roast */}
        <div className={`card card-danger ${mounted ? 'fade-up' : 'opacity-0'}`} style={{ animationDelay: '0.2s', marginBottom: '24px' }}>
          <div className="flex items-center gap-3" style={{ marginBottom: '16px' }}>
            <span className="text-xl">💀</span>
            <h2 className="font-display text-lg font-semibold text-[#ff6b6b]">The Brutal Truth</h2>
          </div>
          <p className="text-[var(--text-secondary)] leading-relaxed text-[15px]">{data.roast}</p>
        </div>

        {/* Replaced By + Survival Tip */}
        <div style={{ display: 'grid', gap: '24px', marginBottom: '48px' }}>
          <div className={`card ${mounted ? 'fade-up' : 'opacity-0'}`} style={{ animationDelay: '0.3s' }}>
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider" style={{ marginBottom: '10px' }}>Replaced By</p>
            <p className="font-display text-lg font-semibold text-white">{data.replacedBy}</p>
          </div>
          
          <div className={`card ${mounted ? 'fade-up' : 'opacity-0'}`} style={{ animationDelay: '0.35s' }}>
            <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider" style={{ marginBottom: '10px' }}>Survival Tip</p>
            <p className="text-[var(--text-secondary)] text-[15px] leading-relaxed italic">&ldquo;{data.survivalTip}&rdquo;</p>
          </div>
        </div>

        {/* Divider */}
        <div className={`glow-line ${mounted ? 'fade-up' : 'opacity-0'}`} style={{ animationDelay: '0.4s', marginBottom: '48px' }} />

        {/* Actions */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${mounted ? 'fade-up' : 'opacity-0'}`} style={{ animationDelay: '0.45s', gap: '12px' }}>
          <a href={shareUrl} target="_blank" rel="noopener noreferrer" className="btn-primary text-center" style={{ padding: '18px 24px', fontSize: '15px' }}>
            Share on 𝕏
          </a>
          <Link href="/" className="btn-ghost" style={{ padding: '18px 24px', fontSize: '15px' }}>
            Try Another
          </Link>
        </div>

        {/* Footer */}
        <div className={`text-center ${mounted ? 'fade-up' : 'opacity-0'}`} style={{ animationDelay: '0.5s', marginTop: '64px', paddingTop: '32px', borderTop: '1px solid var(--border)' }}>
          <div className="flex items-center justify-center text-sm" style={{ gap: '24px' }}>
            <a href="https://x.com/rushirajjj" target="_blank" rel="noopener noreferrer" className="text-[var(--text-muted)] hover:text-white transition-colors">
              𝕏 @rushirajjj
            </a>
            <span className="text-[var(--text-muted)] opacity-30">·</span>
            <a href="https://rushiraj.me" target="_blank" rel="noopener noreferrer" className="text-[var(--text-muted)] hover:text-white transition-colors">
              rushiraj.me
            </a>
          </div>
        </div>

      </div>
    </main>
  );
}

export default function ResultPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg)]">
        <div className="animate-spin h-8 w-8 border-2 border-[var(--orange)] border-t-transparent rounded-full" />
      </div>
    }>
      <ResultContent />
    </Suspense>
  );
}
