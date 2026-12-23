'use client';

import { useState, useEffect, useRef, useCallback, createContext, useContext } from 'react';
import { createPortal } from 'react-dom';
import './TextToSpeech.css';

const LANGUAGES = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'hi-IN', label: 'Hindi' },
  { code: 'ta-IN', label: 'Tamil' },
  { code: 'te-IN', label: 'Telugu' },
  { code: 'kn-IN', label: 'Kannada' },
  { code: 'ml-IN', label: 'Malayalam' },
  { code: 'bn-IN', label: 'Bengali' },
  { code: 'mr-IN', label: 'Marathi' },
  { code: 'gu-IN', label: 'Gujarati' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' },
];

function isNaturalVoice(voice) {
  const name = voice.name.toLowerCase();
  return name.includes('natural') || name.includes('neural') ||
    name.includes('online') || name.includes('wavenet') ||
    name.includes('premium') || name.includes('enhanced');
}

function getPageText() {
  const main = document.querySelector('main');
  if (!main) return '';
  const clone = main.cloneNode(true);
  clone.querySelectorAll('script, style, noscript, nav, button, [aria-hidden="true"]').forEach(el => el.remove());
  return (clone.textContent || '').replace(/\s+/g, ' ').trim();
}

/* ── Context so the Navbar button can toggle the TTS panel ── */
const TTSContext = createContext(null);
export function useTTS() { return useContext(TTSContext); }

/* ── Selection tooltip for speaking highlighted text ── */
function SelectionTooltip({ onSpeak, onStop, isSpeaking }) {
  const [pos, setPos] = useState(null);
  const [selectedText, setSelectedText] = useState('');
  const tooltipRef = useRef(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!mounted) return;

    const checkSelection = () => {
      const sel = window.getSelection();
      const text = sel?.toString().trim();

      if (!text || text.length < 2) {
        setPos(null);
        setSelectedText('');
        return;
      }

      if (!sel.rangeCount) return;
      const range = sel.getRangeAt(0);

      const ttsContainer = document.querySelector('.tts-panel');
      if (ttsContainer && ttsContainer.contains(range.startContainer)) return;

      const rect = range.getBoundingClientRect();
      const scrollX = window.scrollX || window.pageXOffset;
      const scrollY = window.scrollY || window.pageYOffset;
      // Above the selection works on desktop, but on a small screen the selected
      // text is often near the top of the viewport (or the on-screen keyboard/
      // selection handles already crowd that area) — show it below instead.
      const below = window.innerWidth <= 640;

      setSelectedText(text);
      setPos({
        top: below ? rect.bottom + scrollY + 14 : rect.top + scrollY - 50,
        left: rect.left + scrollX + (rect.width / 2),
        below,
      });
    };

    const onMouseUp = () => { setTimeout(checkSelection, 20); };
    const onTouchEnd = () => { setTimeout(checkSelection, 20); };
    const onKeyUp = (e) => { if (e.shiftKey) setTimeout(checkSelection, 20); };

    // Mobile selection is usually adjusted by dragging the native handles after the
    // initial long-press — that drag never fires touchend/mouseup on the document,
    // so touchend alone catches the first selection but misses every later resize.
    // selectionchange fires for all of it; debounced so it doesn't run mid-drag.
    let selChangeTimer;
    const onSelectionChange = () => {
      clearTimeout(selChangeTimer);
      selChangeTimer = setTimeout(checkSelection, 250);
    };

    const onMouseDown = (e) => {
      if (tooltipRef.current && tooltipRef.current.contains(e.target)) return;
      setPos(null);
      setSelectedText('');
    };

    const onScroll = () => {
      if (pos) {
        setPos(null);
        setSelectedText('');
      }
    };

    document.addEventListener('mouseup', onMouseUp, true);
    document.addEventListener('touchend', onTouchEnd, true);
    document.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('selectionchange', onSelectionChange);
    window.addEventListener('scroll', onScroll, true);

    return () => {
      clearTimeout(selChangeTimer);
      document.removeEventListener('mouseup', onMouseUp, true);
      document.removeEventListener('touchend', onTouchEnd, true);
      document.removeEventListener('keyup', onKeyUp, true);
      document.removeEventListener('mousedown', onMouseDown, true);
      document.removeEventListener('selectionchange', onSelectionChange);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [mounted, pos]);

  if (!mounted || !pos || !selectedText) return null;

  const tooltip = (
    <div
      ref={tooltipRef}
      className={`tts-selection-tooltip ${pos.below ? 'tts-selection-tooltip--below' : ''}`}
      style={{ top: pos.top, left: pos.left }}
    >
      {isSpeaking ? (
        <button
          className="tts-selection-btn tts-selection-btn--stop"
          onMouseDown={e => e.preventDefault()}
          onClick={() => { onStop(); setPos(null); setSelectedText(''); }}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
            <rect x="6" y="6" width="12" height="12" rx="1"/>
          </svg>
          Stop
        </button>
      ) : (
        <button
          className="tts-selection-btn"
          onMouseDown={e => e.preventDefault()}
          onClick={() => onSpeak(selectedText)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14">
            <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M15.54 8.46a5 5 0 010 7.07" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Read aloud
        </button>
      )}
    </div>
  );

  return createPortal(tooltip, document.body);
}

/* ── TTS Panel (dropdown from header) ── */
function TTSPanel({ expanded, playing, paused, play, pause, stop, rate, setRate, pitch, setPitch,
  selectedLang, setSelectedLang, availableLangs, filteredVoices, selectedVoice, setSelectedVoice, voiceLabel, onSettingChange }) {

  if (!expanded) return null;

  return createPortal(
    <div className="tts-panel" onClick={e => e.stopPropagation()}>
      <div className="tts-panel__header">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
          <path d="M11 5L6 9H2v6h4l5 4V5z" strokeLinecap="round" strokeLinejoin="round"/>
          <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span>Read Aloud</span>
        {(playing || paused) && (
          <span className="tts-panel__status">
            {paused ? 'Paused' : 'Speaking...'}
          </span>
        )}
      </div>

      <div className="tts-controls">
        {!playing || paused ? (
          <button className="tts-btn tts-btn--play" onClick={play} aria-label={paused ? 'Resume' : 'Play'}>
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </button>
        ) : (
          <button className="tts-btn tts-btn--pause" onClick={pause} aria-label="Pause">
            <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18">
              <path d="M6 4h4v16H6zM14 4h4v16h-4z"/>
            </svg>
          </button>
        )}
        <button className="tts-btn tts-btn--stop" onClick={stop} disabled={!playing && !paused} aria-label="Stop">
          <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16">
            <rect x="6" y="6" width="12" height="12" rx="1"/>
          </svg>
        </button>
      </div>

      <div className="tts-setting">
        <label className="tts-label">Language</label>
        <select
          className="tts-select"
          value={selectedLang}
          onChange={e => { setSelectedLang(e.target.value); if (playing) onSettingChange(); }}
        >
          {availableLangs.map(lang => (
            <option key={lang.code} value={lang.code}>{lang.label}</option>
          ))}
        </select>
      </div>

      {filteredVoices.length > 0 && (
        <div className="tts-setting">
          <label className="tts-label">
            Voice {filteredVoices.some(isNaturalVoice) && <span className="tts-natural-hint">* = natural</span>}
          </label>
          <select
            className="tts-select"
            value={selectedVoice}
            onChange={e => { setSelectedVoice(e.target.value); if (playing) onSettingChange(); }}
          >
            {filteredVoices.map(v => (
              <option key={v.name} value={v.name}>{voiceLabel(v)}</option>
            ))}
          </select>
        </div>
      )}

      <div className="tts-setting">
        <label className="tts-label">Speed: {rate}x</label>
        <input type="range" className="tts-range" min="0.5" max="2" step="0.25"
          value={rate} onChange={e => { setRate(parseFloat(e.target.value)); if (playing) onSettingChange(); }} />
      </div>

      <div className="tts-setting">
        <label className="tts-label">Pitch: {pitch === 1 ? 'Normal' : pitch < 1 ? 'Low' : 'High'}</label>
        <input type="range" className="tts-range" min="0.5" max="1.5" step="0.1"
          value={pitch} onChange={e => { setPitch(parseFloat(e.target.value)); if (playing) onSettingChange(); }} />
      </div>
    </div>,
    document.body
  );
}

/* ── Main TTS Provider — renders context, panel & selection tooltip ── */
export default function TextToSpeech({ children }) {
  const [supported, setSupported] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [allVoices, setAllVoices] = useState([]);
  const [selectedLang, setSelectedLang] = useState('en-IN');
  const [selectedVoice, setSelectedVoice] = useState('');
  const [availableLangs, setAvailableLangs] = useState([]);
  const [speakingSelection, setSpeakingSelection] = useState(false);
  const [pendingResume, setPendingResume] = useState(0);
  const utterRef = useRef(null);
  const fullTextRef = useRef('');
  const charIndexRef = useRef(0);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    setSupported(true);

    const loadVoices = () => {
      const v = speechSynthesis.getVoices();
      setAllVoices(v);
      const available = LANGUAGES.filter(lang =>
        v.some(voice => voice.lang === lang.code || voice.lang.startsWith(lang.code.split('-')[0]))
      );
      setAvailableLangs(available.length ? available : LANGUAGES.slice(0, 1));
    };
    loadVoices();
    speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => speechSynthesis.removeEventListener('voiceschanged', loadVoices);
  }, []);

  const filteredVoices = allVoices
    .filter(v => v.lang === selectedLang || v.lang.startsWith(selectedLang.split('-')[0]))
    .sort((a, b) => {
      const aNatural = isNaturalVoice(a) ? 0 : 1;
      const bNatural = isNaturalVoice(b) ? 0 : 1;
      if (aNatural !== bNatural) return aNatural - bNatural;
      const aExact = a.lang === selectedLang ? 0 : 1;
      const bExact = b.lang === selectedLang ? 0 : 1;
      return aExact - bExact;
    });

  useEffect(() => {
    if (filteredVoices.length) {
      setSelectedVoice(filteredVoices[0].name);
    } else {
      setSelectedVoice('');
    }
  }, [selectedLang, allVoices.length]);

  const stop = useCallback(() => {
    speechSynthesis.cancel();
    utterRef.current = null;
    fullTextRef.current = '';
    charIndexRef.current = 0;
    setPendingResume(0);
    setPlaying(false);
    setPaused(false);
    setSpeakingSelection(false);
  }, []);

  useEffect(() => {
    return () => { speechSynthesis.cancel(); };
  }, []);

  // Close panel on outside click
  useEffect(() => {
    if (!expanded) return;
    const handler = (e) => {
      const panel = document.querySelector('.tts-panel');
      if (panel && !panel.contains(e.target)) {
        setExpanded(false);
      }
    };
    setTimeout(() => document.addEventListener('mousedown', handler), 0);
    return () => document.removeEventListener('mousedown', handler);
  }, [expanded]);

  const speakFrom = useCallback((text, fromIndex = 0) => {
    if (!text) return;
    speechSynthesis.cancel();
    const remaining = text.slice(fromIndex);
    if (!remaining.trim()) {
      fullTextRef.current = '';
      charIndexRef.current = 0;
      setPlaying(false);
      setPaused(false);
      setSpeakingSelection(false);
      utterRef.current = null;
      return;
    }
    fullTextRef.current = text;
    charIndexRef.current = fromIndex;
    const utter = new SpeechSynthesisUtterance(remaining);
    utter.rate = rate;
    utter.pitch = pitch;
    utter.lang = selectedLang;
    const voice = allVoices.find(v => v.name === selectedVoice);
    if (voice) utter.voice = voice;
    utter.onboundary = (e) => {
      if (e.name === 'word') {
        charIndexRef.current = fromIndex + e.charIndex;
      }
    };
    utter.onend = () => { fullTextRef.current = ''; charIndexRef.current = 0; setPlaying(false); setPaused(false); setSpeakingSelection(false); utterRef.current = null; };
    utter.onerror = () => { fullTextRef.current = ''; charIndexRef.current = 0; setPlaying(false); setPaused(false); setSpeakingSelection(false); utterRef.current = null; };
    utterRef.current = utter;
    speechSynthesis.speak(utter);
    setPlaying(true);
  }, [rate, pitch, selectedLang, allVoices, selectedVoice]);

  const speakText = useCallback((text) => {
    fullTextRef.current = '';
    charIndexRef.current = 0;
    speakFrom(text, 0);
  }, [speakFrom]);

  const resumeFromCurrentPos = useCallback(() => {
    if (fullTextRef.current) {
      speakFrom(fullTextRef.current, charIndexRef.current);
    }
  }, [speakFrom]);

  const onSettingChange = useCallback(() => {
    if (fullTextRef.current) {
      speechSynthesis.cancel();
      setPendingResume(n => n + 1);
    }
  }, []);

  useEffect(() => {
    if (pendingResume > 0 && fullTextRef.current && fullTextRef.current.length > 0) {
      const text = fullTextRef.current;
      const idx = charIndexRef.current;
      requestAnimationFrame(() => {
        if (fullTextRef.current === text) {
          speakFrom(text, idx);
        }
      });
    }
  }, [pendingResume, speakFrom]);

  const play = useCallback(() => {
    if (paused) {
      speechSynthesis.resume();
      setPaused(false);
      return;
    }
    speakText(getPageText());
  }, [paused, speakText]);

  // Dedicated "always start fresh" action for the drawer's quick-action button — it
  // guards on tts.playing || tts.paused before calling this, but if `paused` was ever
  // left stuck true with nothing actually queued to resume (e.g. a stale provider
  // state from an earlier interaction), play()'s resume-branch is a silent no-op and
  // never starts anything. This bypasses that branch entirely.
  const readPage = useCallback(() => {
    speakText(getPageText());
  }, [speakText]);

  const speakSelection = useCallback((text) => {
    setSpeakingSelection(true);
    speakText(text);
  }, [speakText]);

  const pause = useCallback(() => {
    speechSynthesis.pause();
    setPaused(true);
  }, []);

  const toggle = useCallback(() => {
    setExpanded(o => !o);
  }, []);

  const voiceLabel = (v) => {
    let name = v.name.replace(/Microsoft |Google /, '');
    if (isNaturalVoice(v)) name += ' *';
    return name;
  };

  const ctx = { supported, toggle, expanded, playing, paused, stop, play, readPage };

  return (
    <TTSContext.Provider value={ctx}>
      {children}
      {supported && (
        <>
          <SelectionTooltip
            onSpeak={speakSelection}
            onStop={stop}
            isSpeaking={speakingSelection && playing}
          />
          <TTSPanel
            expanded={expanded}
            playing={playing}
            paused={paused}
            play={play}
            pause={pause}
            stop={stop}
            rate={rate}
            setRate={setRate}
            pitch={pitch}
            setPitch={setPitch}
            selectedLang={selectedLang}
            setSelectedLang={setSelectedLang}
            availableLangs={availableLangs}
            filteredVoices={filteredVoices}
            selectedVoice={selectedVoice}
            setSelectedVoice={setSelectedVoice}
            voiceLabel={voiceLabel}
            onSettingChange={onSettingChange}
          />
        </>
      )}
    </TTSContext.Provider>
  );
}
