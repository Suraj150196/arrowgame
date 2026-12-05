import React from 'react';
import { Button } from '../components/Button';
import { HapticsIcon, MusicIcon, SoundIcon } from '../components/Icons';
import { PlayerSaveData } from '../storage/db';

interface PauseModalProps {
  settings: PlayerSaveData['settings'];
  onResume: () => void;
  onRestart: () => void;
  onUpdateSettings: (partial: Partial<PlayerSaveData['settings']>) => void;
  onQuit: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  settings,
  onResume,
  onRestart,
  onUpdateSettings,
  onQuit,
}) => {
  return (
    <div className="modal-backdrop">
      <div className="mono-panel modal-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#71717A', letterSpacing: '0.2em', marginBottom: 4 }}>
            PAUSED
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Game Paused</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <button
            className="btn-3d btn-glass"
            style={{
              padding: '12px 6px',
              fontSize: 12,
              flexDirection: 'column',
              gap: 6,
              borderColor: settings.soundEnabled ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.08)',
            }}
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          >
            <SoundIcon size={20} enabled={settings.soundEnabled} />
            <span>SFX {settings.soundEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            className="btn-3d btn-glass"
            style={{
              padding: '12px 6px',
              fontSize: 12,
              flexDirection: 'column',
              gap: 6,
              borderColor: settings.musicEnabled ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.08)',
            }}
            onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
          >
            <MusicIcon size={20} enabled={settings.musicEnabled} />
            <span>Music {settings.musicEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            className="btn-3d btn-glass"
            style={{
              padding: '12px 6px',
              fontSize: 12,
              flexDirection: 'column',
              gap: 6,
              borderColor: settings.hapticsEnabled ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.08)',
            }}
            onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
          >
            <HapticsIcon size={20} enabled={settings.hapticsEnabled} />
            <span>Haptics {settings.hapticsEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>

        <Button fullWidth size="lg" variant="primary" onClick={onResume}>
          Resume Game
        </Button>
        <Button fullWidth variant="glass" onClick={onRestart}>
          Restart Level
        </Button>
        <Button fullWidth variant="glass" onClick={onQuit}>
          Main Menu
        </Button>
      </div>
    </div>
  );
};
