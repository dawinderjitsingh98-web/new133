// Default scoreboard state factory
export function defaultScoreboard(sport) {
  return {
    sport,
    teamA: { name: 'Team A', logo: '', score: 0 },
    teamB: { name: 'Team B', logo: '', score: 0 },
    matchName: 'Match 1',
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
