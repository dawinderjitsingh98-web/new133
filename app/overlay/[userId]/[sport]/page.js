'use client';
import { useEffect, useState, useRef, use } from 'react';

const hexToRgba = (hex, alpha) => {
  const h = (hex || '#000000').replace('#', '');
  const bigint = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  const r = (bigint >> 16) & 255, g = (bigint >> 8) & 255, b = bigint & 255;
  return `rgba(${r},${g},${b},${alpha})`;
};

const scoreDisplay = (n) => (n % 1 === 0 ? n : n.toFixed(1));

function CustomOverlay({ state }) {
  const co = state.customOverlay;
  const fmtTime = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  const map = {
    teamAName: state.teamA?.name || '',
    teamBName: state.teamB?.name || '',
    teamAScore: scoreDisplay(state.teamA?.score ?? 0),
    teamBScore: scoreDisplay(state.teamB?.score ?? 0),
    matchName: state.matchName || '',
    tournament: state.tournament || '',
    venue: state.venue || '',
    referee: state.referee || '',
    matchStatus: state.matchStatus || '',
    timer: fmtTime(state.timer?.seconds || 0),
    period: `Period ${state.period ?? 1}`,
    half: `Half ${state.half ?? 1}`,
  };
  return (
    <div className="absolute inset-0" style={{ width: 1920, height: 1080 }}>
      {co.pngUrl && <img src={co.pngUrl} alt="" className="absolute inset-0 w-full h-full object-contain" draggable={false} />}
      {Object.entries(co.elements || {}).map(([key, el]) => el.show && map[key] !== undefined && (
        <div key={key} className="absolute" style={{
          left: `${el.x}%`, top: `${el.y}%`, transform: 'translate(-50%, -50%)',
          color: el.color, fontSize: `${el.fontSize}px`, fontWeight: el.bold ? 900 : 500,
          fontStyle: el.italic ? 'italic' : 'normal',
          fontFamily: el.fontFamily || 'Inter, sans-serif',
          letterSpacing: `${el.letterSpacing || 0}px`,
          textShadow: '0 4px 20px rgba(0,0,0,0.9)', whiteSpace: 'nowrap', lineHeight: 1,
        }}>{map[key]}</div>
      ))}
    </div>
  );
}

function DefaultOverlay({ state }) {
  const s = state;
  const isKabaddi = s.sport === 'kabaddi';
  const fmtTime = (t) => `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;

  return (
    <>
      {/* Top match banner */}
      {(s.showMatchName !== false && s.matchName) && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 flex items-center gap-4">
          <div className="px-6 py-2 rounded-full bg-black/70 backdrop-blur border border-blue-500/40 text-white">
            {!isKabaddi && <div className="text-xs uppercase tracking-widest text-blue-300">{s.tournament}</div>}
            <div className="text-sm text-center font-semibold">
              {s.matchName}
              {!isKabaddi && s.venue && <> • {s.venue}</>}
            </div>
          </div>
        </div>
      )}

      {/* Main scoreboard */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 flex items-stretch shadow-2xl overflow-hidden rounded-2xl border border-blue-500/40" style={{ minWidth: 900 }}>
        {/* Team A */}
        <div className="flex items-center gap-4 px-8 py-4 bg-gradient-to-r from-blue-700 to-blue-900 text-white min-w-[380px]">
          {s.teamA.logo && <img src={s.teamA.logo} alt="" className="w-16 h-16 object-contain rounded bg-white/10 p-1" />}
          <div className="flex-1">
            <div className="text-3xl font-black leading-tight truncate">{s.teamA.name}</div>
          </div>
          <div className="text-6xl font-black tabular-nums text-glow">{scoreDisplay(s.teamA.score)}</div>
        </div>

        {/* Center info */}
        <div className="flex flex-col items-center justify-center px-6 py-2 bg-black/90 text-white border-x border-blue-500/30 min-w-[140px]">
          {!isKabaddi && <div className="text-xs uppercase tracking-widest text-blue-300">{s.matchStatus}</div>}
          {!isKabaddi && <div className="text-3xl font-mono font-bold tabular-nums">{fmtTime(s.timer.seconds)}</div>}
          {isKabaddi && <div className="text-xl font-bold tabular-nums text-blue-300">VS</div>}
          <div className="text-xs uppercase tracking-wider text-slate-400">{s.sport}{!isKabaddi && ` • P${s.period} • H${s.half}`}</div>
        </div>

        {/* Team B */}
        <div className="flex items-center gap-4 px-8 py-4 bg-gradient-to-l from-red-700 to-pink-900 text-white min-w-[380px] flex-row-reverse">
          {s.teamB.logo && <img src={s.teamB.logo} alt="" className="w-16 h-16 object-contain rounded bg-white/10 p-1" />}
          <div className="flex-1 text-right">
            <div className="text-3xl font-black leading-tight truncate">{s.teamB.name}</div>
          </div>
          <div className="text-6xl font-black tabular-nums text-glow">{scoreDisplay(s.teamB.score)}</div>
        </div>
      </div>

      {/* Referee bottom-right (non-kabaddi only) */}
      {!isKabaddi && s.referee && (
        <div className="absolute bottom-32 right-8 px-4 py-2 rounded-lg bg-black/60 backdrop-blur text-white text-sm border border-blue-500/30">
          <span className="text-blue-300 uppercase text-xs tracking-widest mr-2">Referee</span>{s.referee}
        </div>
      )}
    </>
  );
}

export default function OverlayPage({ params }) {
  const { userId, sport } = use(params);
  const [state, setState] = useState(null);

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

  const useCustom = state.customOverlay?.enabled && state.customOverlay?.pngUrl;

  return (
    <div className="w-screen h-screen relative" style={{ background: 'transparent', width: 1920, height: 1080 }}>
      {useCustom ? <CustomOverlay state={state} /> : <DefaultOverlay state={state} />}

      {/* Scrolling text lines at bottom */}
      <div className="absolute bottom-0 left-0 right-0">
        {state.scrolling.filter((l) => l.enabled && l.text).map((line, i) => {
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
