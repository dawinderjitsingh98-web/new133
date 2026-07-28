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
      { enabled: true, text: 'Welcome to Nirbaan TV Live Broadcast', direction: 'left', speed: 40, color: '#ffffff', bg: '#0b1220', font: 'Inter', size: 22, bold: true },
      { enabled: false, text: '', direction: 'left', speed: 40, color: '#ffffff', bg: '#111827', font: 'Inter', size: 20, bold: false },
      { enabled: false, text: '', direction: 'left', speed: 40, color: '#ffffff', bg: '#1f2937', font: 'Inter', size: 20, bold: false },
    ],
    history: [],
    historyIndex: -1,
    updatedAt: new Date(),
  };
}

// Apply Kabaddi first-point rule
export function applyScoreDelta(state, team, delta) {
  const key = team === 'A' ? 'teamA' : 'teamB';
  const kabKey = team === 'A' ? 'firstPointA' : 'firstPointB';
  let newScore = state[key].score;
  if (state.sport === 'kabaddi' && delta > 0 && !state.kabaddi[kabKey] && newScore === 0) {
    // First scoring point for this team becomes 1.5, subsequent deltas normal
    newScore = 1.5;
    state.kabaddi = { ...state.kabaddi, [kabKey]: true };
  } else {
    newScore = Math.max(0, newScore + delta);
  }
  state[key] = { ...state[key], score: newScore };
  return state;
}
