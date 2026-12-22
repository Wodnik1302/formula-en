import React, { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { speakEnglish, isSpeechSupported } from '../lib/audio.js';

export default function AudioButtons({ text, settings, compact = false, showLabel = false }) {
  const [playingKind, setPlayingKind] = useState(null);
  const supported = isSpeechSupported();

  const handlePlay = (kind, e) => {
    if (e) e.stopPropagation();
    const rate = kind === 'slow' ? settings?.slowRate || 0.7 : settings?.normalRate || 0.96;
    const ok = speakEnglish(text, {
      rate,
      voiceURI: settings?.voiceURI || '',
      onStart: () => setPlayingKind(kind),
      onEnd: () => setPlayingKind(null),
    });
    if (!ok) setPlayingKind(null);
  };

  if (!supported) {
    return null;
  }

  return (
    <div className="audio-controls">
      <button
        type="button"
        className={showLabel ? 'btn btn-soft btn-sm' : `icon-btn ${playingKind === 'normal' ? 'playing' : ''}`}
        onClick={(e) => handlePlay('normal', e)}
        title="Озвучить на английском"
        aria-label={`Озвучить: ${text}`}
      >
        <Volume2 size={compact ? 16 : 18} />
        {showLabel && <span>{playingKind === 'normal' ? 'Играет…' : 'Озвучить'}</span>}
      </button>
      <button
        type="button"
        className={`slow-btn ${playingKind === 'slow' ? 'playing' : ''}`}
        style={
          playingKind === 'slow'
            ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' }
            : undefined
        }
        onClick={(e) => handlePlay('slow', e)}
        title="Медленная озвучка"
        aria-label={`Медленная озвучка: ${text}`}
      >
        {Math.round((settings?.slowRate || 0.7) * 100) / 100}×
      </button>
    </div>
  );
}
