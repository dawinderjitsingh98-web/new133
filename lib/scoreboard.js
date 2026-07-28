// Default scoreboard state factory
export function defaultScoreboard(sport) {
  const isKabaddi = sport === 'kabaddi';
  const baseElements = {
    teamAName: { x: 15, y: 45, fontSize: 48, color: '#ffffff', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
    teamBName: { x: 85, y: 45, fontSize: 48, color: '#ffffff', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
    teamAScore: { x: 35, y: 45, fontSize: 96, color: '#ffff00', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
    teamBScore: { x: 65, y: 45, fontSize: 96, color: '#ffff00', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
    matchName: { x: 50, y: 10, fontSize: 32, color: '#ffffff', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
  };
  const extraElements = isKabaddi ? {} : {
    tournament: { x: 50, y: 5, fontSize: 22, color: '#93c5fd', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 2, show: true },
    venue: { x: 50, y: 92, fontSize: 20, color: '#e2e8f0', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: false },
    referee: { x: 90, y: 85, fontSize: 18, color: '#e2e8f0', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: false },
    matchStatus: { x: 50, y: 20, fontSize: 24, color: '#22d3ee', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 1, show: true },
    timer: { x: 50, y: 15, fontSize: 42, color: '#ffffff', bold: true, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: true },
    period: { x: 45, y: 25, fontSize: 20, color: '#94a3b8', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: false },
    half: { x: 55, y: 25, fontSize: 20, color: '#94a3b8', bold: false, italic: false, fontFamily: 'Inter', letterSpacing: 0, show: false },
  };
  return {
    sport,
    teamA: { name: 'Team A', logo: '', score: 0 },
    teamB: { name: 'Team B', logo: '', score: 0 },
    matchName: 'Match 1',
    showMatchName: true,
    tournament: 'Tournament',
    venue: 'Venue',
    referee: 'Referee',
    timer: { seconds: 0, running: false, startedAt: null },
    period: 1,
    half: 1,
    matchStatus: 'Not Started',
    visible: true,
    kabaddi: { firstPointA: false, firstPointB: false },
    scrolling: [
      { enabled: true, text: 'Welcome to Nirbaan TV Live Broadcast', direction: 'left', speed: 40, color: '#ffffff', bg: '#0b1220', font: 'Inter', size: 22, bold: true, textOpacity: 1, bgOpacity: 0.85 },
      { enabled: false, text: '', direction: 'left', speed: 40, color: '#ffffff', bg: '#111827', font: 'Inter', size: 20, bold: false, textOpacity: 1, bgOpacity: 0.85 },
      { enabled: false, text: '', direction: 'left', speed: 40, color: '#ffffff', bg: '#1f2937', font: 'Inter', size: 20, bold: false, textOpacity: 1, bgOpacity: 0.85 },
    ],
    customOverlay: {
      enabled: false,
      pngUrl: '',
      elements: { ...baseElements, ...extraElements },
    },
    history: [],
    historyIndex: -1,
    updatedAt: new Date(),
  };
}

// Apply score delta (no auto rule — use dedicated +1.5 button for Kabaddi)
export function applyScoreDelta(state, team, delta) {
  const key = team === 'A' ? 'teamA' : 'teamB';
  const newScore = Math.max(0, (state[key].score || 0) + Number(delta));
  state[key] = { ...state[key], score: newScore };
  // Track that a scoring event happened for kabaddi (for reset-first-point compatibility)
  if (state.sport === 'kabaddi' && delta > 0) {
    const kabKey = team === 'A' ? 'firstPointA' : 'firstPointB';
    state.kabaddi = { ...state.kabaddi, [kabKey]: true };
  }
  return state;
}
