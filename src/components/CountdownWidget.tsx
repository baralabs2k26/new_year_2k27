import { useEffect, useState } from 'react';

interface CountdownState {
  isNewYear: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdown(): CountdownState {
  const target = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const now = Date.now();
  const diff = target - now;
  if (diff <= 0) {
    return { isNewYear: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1_000);
  return { isNewYear: false, days, hours, minutes, seconds };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export function CountdownWidget() {
  const [state, setState] = useState<CountdownState>(() => computeCountdown());

  useEffect(() => {
    const id = window.setInterval(() => setState(computeCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (state.isNewYear) {
    return (
      <div className="text-center">
        <p className="text-xs tracking-[0.2em] text-[#e9d59b]">The New Era Has Begun</p>
        <p className="font-display text-3xl sm:text-4xl font-bold gold-gradient-text mt-1 tabular-nums">
          Happy 2027
        </p>
      </div>
    );
  }

  const units = [
    { label: 'Days', value: pad(state.days) },
    { label: 'Hours', value: pad(state.hours) },
    { label: 'Min', value: pad(state.minutes) },
    { label: 'Sec', value: pad(state.seconds) },
  ];

  return (
    <div className="flex flex-col items-center">
      <p className="text-[11px] tracking-[0.2em] text-[#e9d59b] mb-2">
        Countdown to 2027
      </p>
      <div className="flex items-center gap-3 sm:gap-5 tabular-nums">
        {units.map((u, idx) => (
          <div key={u.label} className="flex items-center gap-3 sm:gap-5">
            <div className="text-center">
              <div className="font-display text-2xl sm:text-3xl font-bold gold-gradient-text leading-none">
                {u.value}
              </div>
              <div className="text-[10px] tracking-wider text-[#b7b1a4] mt-1">{u.label}</div>
            </div>
            {idx < units.length - 1 && (
              <span className="text-[#d4af37]/50 text-xl font-light pb-3">:</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
