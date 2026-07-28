'use client';
import { useEffect, useState, useRef, use } from 'react';

export default function OverlayPage({ params }) {
  const { userId, sport } = use(params);
  const [state, setState] = useState(null);
  const etagRef = useRef(null);

  useEffect(() => {
    document.documentElement.classList.add('overlay');
    let alive = true;
    const tick = async () => {
      try {
        const r = await fetch(`/api/overlay/${userId}/${sport}`, { cache: 'no-store' });
        if (r.ok) {
          const data = await r.json();
          if (alive) setState(data);
        }
      } catch {}
      if (alive) setTimeout(tick, 250);
    };
    tick();
    return () => { alive = false; document.documentElement.classList.remove('overlay'); };
  }, [userId, sport]);

  if (!state || !state.visible) return null;

  const s = state;
  const fmtTime = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  const scoreDisplay = (n) => n % 1 === 0 ? n : n.toFixed(1);

  return (
    <div className="w-screen h-screen relative" style={{ background: 'transparent', width: 1920, height: 1080 }}>
      {/* Top match banner */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-4">
        <div className="px-6 py-2 rounded-full bg-black/70 backdrop-blur border border-blue-500/40 text-white">
          <div className="text-xs uppercase tracking-widest text-blue-300">{s.tournament}</div>
          <div className="text-sm text-center font-semibold">{s.matchName} • {s.venue}</div>
        </div>
      </div>

      {/* Main scoreboard */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 flex items-stretch shadow-2xl overflow-hidden rounded-2xl border border-blue-500/40" style={{ minWidth: 900 }}>
        {/* Team A */}
        <div className="flex items-center gap-4 px-8 py-4 bg-gradient-to-r from-blue-700 to-blue-900 text-white min-w-[380px]">
          {s.teamA.logo && <img src={s.teamA.logo} alt="" className="w-16 h-16 object-contain rounded bg-white/10 p-1" />}
          <div className="flex-1">
            <div className="text-xs uppercase tracking-widest opacity-70">Team A</div>
            <div className="text-3xl font-black leading-tight truncate">{s.teamA.name}</div>
          </div>
          <div className="text-6xl font-black tabular-nums text-glow">{scoreDisplay(s.teamA.score)}</div>
        </div>

        {/* Center info */}
        <div className="flex flex-col items-center justify-center px-6 py-2 bg-black/90 text-white border-x border-blue-500/30">
          <div className="text-xs uppercase tracking-widest text-blue-300">{s.matchStatus}</div>
          <div className="text-3xl font-mono font-bold tabular-nums">{fmtTime(s.timer.seconds)}</div>
          <div className="text-xs uppercase tracking-wider text-slate-400">{s.sport} • P{s.period} • H{s.half}</div>
        </div>

        {/* Team B */}
        <div className="flex items-center gap-4 px-8 py-4 bg-gradient-to-l from-red-700 to-pink-900 text-white min-w-[380px] flex-row-reverse">
          {s.teamB.logo && <img src={s.teamB.logo} alt="" className="w-16 h-16 object-contain rounded bg-white/10 p-1" />}
          <div className="flex-1 text-right">
            <div className="text-xs uppercase tracking-widest opacity-70">Team B</div>
            <div className="text-3xl font-black leading-tight truncate">{s.teamB.name}</div>
          </div>
          <div className="text-6xl font-black tabular-nums text-glow">{scoreDisplay(s.teamB.score)}</div>
        </div>
      </div>

      {/* Referee bottom-right */}
      {s.referee && (
        <div className="absolute bottom-32 right-8 px-4 py-2 rounded-lg bg-black/60 backdrop-blur text-white text-sm border border-blue-500/30">
          <span className="text-blue-300 uppercase text-xs tracking-widest mr-2">Referee</span>{s.referee}
        </div>
      )}

      {/* Scrolling text lines at bottom */}
      <div className="absolute bottom-0 left-0 right-0">
        {s.scrolling.filter((l) => l.enabled && l.text).map((line, i) => {
          // Convert hex + opacity to rgba
          const hexToRgba = (hex, alpha) => {
            const h = (hex || '#000000').replace('#', '');
            const bigint = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
            const r = (bigint >> 16) & 255, g = (bigint >> 8) & 255, b = bigint & 255;
            return `rgba(${r},${g},${b},${alpha})`;
          };
          const bgRgba = hexToRgba(line.bg, line.bgOpacity ?? 0.85);
          const textRgba = hexToRgba(line.color, line.textOpacity ?? 1);
          return (
            <div key={i} className="overflow-hidden whitespace-nowrap" style={{ background: bgRgba }}>
              <span className={`marquee ${line.direction === 'right' ? 'reverse' : ''}`} style={{ animationDuration: `${line.speed}s`, fontSize: line.size, fontWeight: line.bold ? 800 : 500, padding: '8px 0', color: textRgba }}>
                {line.text}&nbsp;&nbsp;•&nbsp;&nbsp;{line.text}&nbsp;&nbsp;•&nbsp;&nbsp;{line.text}&nbsp;&nbsp;•&nbsp;&nbsp;
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
