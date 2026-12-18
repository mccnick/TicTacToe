import { useCallback, useEffect, useRef, useState } from 'react'
import { ActionButtons, DPad, Joystick } from './Controls.jsx'
import { GAMES } from './games/index.js'
import { createInputHub, KEY_BINDINGS } from './input.js'
import { BootScreen, CodeScreen, GameOverScreen, MenuScreen, NameScreen } from './screens.jsx'
import { isMuted, setMuted, sfx, unlockAudio } from './sound.js'
import { isUnlocked } from './unlock.js'

function isTypingTarget(target) {
  return target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
}

function ArcadeCabinet() {
  const [input] = useState(createInputHub)
  const [phase, setPhase] = useState('off')
  const [playerName, setPlayerName] = useState('')
  const [menuIndex, setMenuIndex] = useState(0)
  const [activeGameId, setActiveGameId] = useState(null)
  const [finalScore, setFinalScore] = useState(0)
  const [finalHeading, setFinalHeading] = useState('')
  const [runId, setRunId] = useState(0)
  const [muted, setMutedState] = useState(isMuted)
  const screenRef = useRef(null)

  const activeGame = GAMES.find((game) => game.id === activeGameId)
  const poweredOn = phase !== 'off'

  useEffect(() => {
    if (!poweredOn) return undefined

    function onKey(event) {
      const button = KEY_BINDINGS[event.key]
      if (!button || event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return
      const activatesFocusedControl =
        (event.key === 'Enter' || event.key === ' ') &&
        event.target instanceof HTMLElement &&
        event.target.closest('a, button')
      if (activatesFocusedControl) return
      event.preventDefault()
      input.hold('keyboard', button, event.type === 'keydown')
    }
    function releaseAll() {
      input.releaseAll()
    }

    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    window.addEventListener('blur', releaseAll)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
      window.removeEventListener('blur', releaseAll)
      input.releaseAll()
    }
  }, [poweredOn, input])

  useEffect(() => {
    if (phase !== 'playing') return undefined
    return input.subscribe((button) => {
      if (button === 'b') {
        sfx.back()
        setPhase('menu')
      }
    })
  }, [phase, input])

  function powerOn() {
    unlockAudio()
    sfx.power()
    setPhase('boot')
    // Leave the POWER button so Enter/Space reach the arcade instead of switching it straight off.
    screenRef.current?.focus({ preventScroll: true })
  }

  function powerOff() {
    sfx.back()
    setPhase('off')
    setActiveGameId(null)
  }

  const finishBoot = useCallback(() => {
    const next = isUnlocked() ? 'name' : 'code'
    setPhase((current) => (current === 'boot' ? next : current))
  }, [])

  const finishUnlock = useCallback(() => setPhase((current) => (current === 'code' ? 'name' : current)), [])

  const handleGameOver = useCallback((score, heading = '') => {
    if (!heading) sfx.gameOver()
    setFinalScore(score)
    setFinalHeading(heading)
    setPhase('gameover')
  }, [])

  function startGame(gameId) {
    sfx.select()
    setActiveGameId(gameId)
    setRunId((id) => id + 1)
    setPhase('playing')
  }

  function chooseMenuItem(item) {
    if (item.type === 'name') {
      sfx.select()
      setPhase('name')
    } else {
      startGame(item.id)
    }
  }

  function toggleMute() {
    unlockAudio()
    setMuted(!muted)
    setMutedState(!muted)
  }

  let screen = null
  if (phase === 'boot') {
    screen = <BootScreen input={input} onDone={finishBoot} />
  } else if (phase === 'code') {
    screen = <CodeScreen input={input} onUnlock={finishUnlock} />
  } else if (phase === 'name') {
    screen = (
      <NameScreen
        input={input}
        onSubmit={(name) => {
          setPlayerName(name)
          setPhase('menu')
        }}
      />
    )
  } else if (phase === 'menu') {
    screen = (
      <MenuScreen
        input={input}
        games={GAMES}
        playerName={playerName}
        selectedIndex={menuIndex}
        onSelectIndex={setMenuIndex}
        onChoose={chooseMenuItem}
      />
    )
  } else if (phase === 'playing' && activeGame) {
    const GameComponent = activeGame.component
    screen = <GameComponent key={runId} input={input} onGameOver={handleGameOver} />
  } else if (phase === 'gameover' && activeGame) {
    screen = (
      <GameOverScreen
        key={runId}
        input={input}
        game={activeGame}
        playerName={playerName}
        score={finalScore}
        heading={finalHeading}
        onReplay={() => startGame(activeGame.id)}
        onMenu={() => {
          sfx.back()
          setPhase('menu')
        }}
      />
    )
  }

  return (
    <div className={`arcade-cabinet${poweredOn ? ' is-on' : ''}`}>
      <div className="arcade-marquee">
        <span>BLANKEYY'S</span>
        <span>ARCADE</span>
      </div>

      <div className="arcade-bezel">
        <div ref={screenRef} tabIndex={-1} className={`arcade-screen arcade-phase-${phase}`}>
          <div className="arcade-screen-content">{screen}</div>
        </div>
      </div>

      <div className="arcade-panel">
        <DPad input={input} disabled={!poweredOn} />
        <Joystick input={input} disabled={!poweredOn} />
        <ActionButtons input={input} disabled={!poweredOn} />
      </div>

      <div className="arcade-panel-footer">
        <button
          type="button"
          className={`arcade-small-button arcade-power-button${poweredOn ? ' is-active' : ''}`}
          onClick={poweredOn ? powerOff : powerOn}
          aria-pressed={poweredOn}
        >
          <span className="arcade-led" aria-hidden="true" />
          POWER
        </button>
        <button
          type="button"
          className="arcade-small-button"
          onClick={toggleMute}
          aria-pressed={!muted}
        >
          SOUND {muted ? 'OFF' : 'ON'}
        </button>
      </div>
    </div>
  )
}

export default ArcadeCabinet
