/* TableTop — app root: router, game logic, theme + accent + tweaks. */

const { useState: u, useEffect: uE, useRef: uR, useCallback: uC } = React;

const ROSTER = ['You', 'Maya', 'Leo', 'Priya', 'Sam', 'Nadia', 'Theo', 'Ivy'];
const ACCENTS = {
  '#e8536f': { h: '#d8455f', p: '#c33a52', s: '#fdecef' }, // rose
  '#b42460': { h: '#951a4f', p: '#74143e', s: '#fdeef3' }, // magenta
  '#f06c48': { h: '#db4f29', p: '#b53e1f', s: '#fff1ec' }, // coral
};

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "dark": true,
  "accent": "#e8536f",
  "players": 4
}/*EDITMODE-END*/;

const ME = 'p0';   // the player holding this phone

function makeCode() { return String(Math.floor(1000 + Math.random() * 9000)); }
function seedPlayers(count, myName) {
  return Array.from({ length: count }).map((_, i) => ({
    id: 'p' + i,
    name: i === 0 ? (myName.trim() || 'You') : ROSTER[i],
    host: i === 0,
  }));
}

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  const [screen, setScreen] = u('home');     // home | game | end
  const [sheetOpen, setSheetOpen] = u(false);
  const [sheetStep, setSheetStep] = u('start'); // start | join | lobby  (home setup sheet)
  const [role, setRole] = u('host');
  const [name, setName] = u('');
  const [gameName, setGameName] = u('');    // what the table is playing (set in lobby)
  const [code, setCode] = u('4827');
  const [players, setPlayers] = u(() => seedPlayers(4, ''));
  const [config, setConfig] = u({ timerOn: false, turnSecs: 5 * 60, endMode: 'open', fixedRounds: 5 });

  // game runtime
  const [activeIndex, setActiveIndex] = u(0);
  const [round, setRound] = u(1);
  const [turns, setTurns] = u(0);
  const [elapsed, setElapsed] = u(0);
  const [trigger, setTrigger] = u(null);     // { by, round } once "End after this round" is called
  const [dialog, setDialog] = u(null);       // { title, body, action, onConfirm, onCancel }
  const startTs = uR(0);

  // ---- apply theme ----
  uE(() => {
    document.documentElement.setAttribute('data-theme', t.dark ? 'dark' : 'light');
  }, [t.dark]);

  // ---- apply accent ----
  uE(() => {
    const a = t.accent, x = ACCENTS[a] || ACCENTS['#e8536f'];
    const r = document.documentElement.style;
    // Rose is the brand default: app.css holds its light and dark values.
    if (a === TWEAK_DEFAULTS.accent) {
      ['--accent', '--accent-hover', '--accent-press', '--accent-soft', '--focus-ring', '--stop'].forEach((v) => r.removeProperty(v));
      return;
    }
    r.setProperty('--accent', a);
    r.setProperty('--accent-hover', x.h);
    r.setProperty('--accent-press', x.p);
    r.setProperty('--accent-soft', x.s);
    r.setProperty('--focus-ring', a);
    r.setProperty('--stop', a);
  }, [t.accent]);

  // ---- keep demo roster sized to tweak while not mid-game ----
  uE(() => {
    if (screen === 'home' && sheetStep !== 'lobby') setPlayers(seedPlayers(t.players, name));
  }, [t.players]); // eslint-disable-line

  // ---- session clock ----
  uE(() => {
    if (screen !== 'game') return;
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - startTs.current) / 1000)), 1000);
    return () => clearInterval(id);
  }, [screen]);

  const onTheme = () => setTweak('dark', !t.dark);

  // ---- confirmation dialog ----
  const ask = (d) => setDialog(d);
  const closeDialog = (done) => { const d = dialog; setDialog(null); if (done) d.onConfirm(); else d.onCancel?.(); };

  // ---- navigation ----
  const goCreate = () => {
    setRole('host'); setPlayers(seedPlayers(t.players, name)); setCode(makeCode()); setGameName(''); setSheetStep('lobby');
  };
  const goJoin = (c) => {
    setRole('guest');
    const ps = seedPlayers(t.players, name).map((p, i) => i === 0 ? { ...p, host: false } : p);
    ps[1] = { ...ps[1], host: true };          // someone else hosts
    setPlayers(ps); setCode(c); setGameName(''); setSheetStep('lobby');
  };
  const leaveTable = () => ask({
    title: role === 'host' ? 'Close this table?' : 'Leave this table?',
    body: role === 'host' ? 'Everyone in the lobby will be sent back to the start.' : 'You can rejoin with the same code.',
    action: role === 'host' ? 'Close table' : 'Leave',
    onConfirm: () => { setSheetStep('start'); setRole('host'); },
  });
  // closing the sheet keeps you seated in the lobby; otherwise it starts over
  const closeSheet = () => {
    setSheetOpen(false);
    if (sheetStep !== 'lobby') setTimeout(() => setSheetStep('start'), 320);
  };

  // ---- lobby reorder ----
  const move = (from, to) => setPlayers((arr) => {
    const a = [...arr]; const [m] = a.splice(from, 1); a.splice(to, 0, m); return a;
  });
  const shuffle = () => setPlayers((arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  });
  const reverse = () => setPlayers((arr) => [...arr].reverse());
  const removePlayer = (id) => setPlayers((arr) => arr.filter((p) => p.id !== id));

  // ---- start ----
  const startGame = (random) => {
    setActiveIndex(random ? (Math.random() * players.length) | 0 : 0);
    setRound(1); setTurns(0); setElapsed(0); setTrigger(null); startTs.current = Date.now();
    setSheetOpen(false);
    setScreen('game');
  };

  // ---- advance turn ----
  const endTurn = () => {
    setTurns(turns + 1);
    const next = (activeIndex + 1) % players.length;
    if (next === 0) {
      const lastRound = (config.endMode === 'fixed' && round >= config.fixedRounds) || trigger;
      if (lastRound) return endGame();
      setRound(round + 1);
    }
    setActiveIndex(next);
  };

  const endGame = () => setScreen('end');
  const askEnd = () => ask({
    title: 'End the game?', body: 'This ends the game for everyone at the table.',
    action: 'End game', onConfirm: endGame,
  });
  const askTrigger = () => ask({
    title: 'End after this round?', body: 'The current round will finish, then the game ends for everyone.',
    action: 'End after round',
    onConfirm: () => setTrigger({ by: players.find((p) => p.id === ME)?.name ?? '', round }),
  });
  const playAgain = () => { setScreen('home'); setSheetStep('lobby'); setSheetOpen(true); };
  const goHome = () => { setScreen('home'); setSheetOpen(false); setSheetStep('start'); setRole('host'); };

  const stats = { game: gameName.trim(), duration: elapsed, players: players.length, turns, trigger,
    // stopped right at the start of a new round: that round wasn't played
    rounds: Math.max(round - (activeIndex === 0 && turns > 0 ? 1 : 0), 1) };

  return (
    <React.Fragment>
      <div className="canvas">
        <StatusBar />
        {screen === 'home' && (
          <HomeScreen
            sheetOpen={sheetOpen} onOpenSheet={() => setSheetOpen(true)} onCloseSheet={closeSheet}
            step={sheetStep} setStep={setSheetStep}
            name={name} setName={setName} onCreate={goCreate} onJoin={goJoin} onLeave={leaveTable}
            code={code} role={role} players={players} move={move} shuffle={shuffle} reverse={reverse}
            remove={removePlayer} ask={ask} gameName={gameName} setGameName={setGameName}
            config={config} setConfig={setConfig} onStart={startGame}
            theme={t.dark ? 'dark' : 'light'} onTheme={onTheme}
          />
        )}
        {screen === 'game' && (
          <GameScreen
            players={players} activeIndex={activeIndex} round={round} turns={turns}
            myId={ME} isHost={role === 'host'} trigger={trigger} onTrigger={askTrigger}
            endMode={config.endMode} fixedRounds={config.fixedRounds}
            timerOn={config.timerOn} turnSecs={config.turnSecs} sessionElapsed={elapsed}
            onEndTurn={endTurn} onEndGame={askEnd} onSimulateEnd={endGame}
            theme={t.dark ? 'dark' : 'light'} onTheme={onTheme}
          />
        )}
        {screen === 'end' && (
          <EndScreen stats={stats} onAgain={playAgain} onHome={goHome} theme={t.dark ? 'dark' : 'light'} onTheme={onTheme} />
        )}
        {dialog && <ConfirmDialog {...dialog} onConfirm={() => closeDialog(true)} onCancel={() => closeDialog(false)} />}
      </div>

      <TweaksPanel>
        <TweakSection label="Appearance" />
        <TweakToggle label="Dark mode" value={t.dark} onChange={(v) => setTweak('dark', v)} />
        <TweakColor label="Accent" value={t.accent}
          options={['#e8536f', '#b42460', '#f06c48']}
          onChange={(v) => setTweak('accent', v)} />
        <TweakSection label="Demo" />
        <TweakSlider label="Players" value={t.players} min={3} max={8} step={1}
          onChange={(v) => setTweak('players', v)} />
      </TweaksPanel>
    </React.Fragment>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
