import React from 'react';
import { Button } from '../components/Button';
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
      <div className="glass-card modal-panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ margin: 0, textAlign: 'center', fontSize: 22, fontWeight: 800 }}>Game Paused</h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <button
            className="btn-3d btn-glass"
            style={{ padding: '10px 6px', fontSize: 12, flexDirection: 'column', gap: 4 }}
            onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          >
            <span style={{ fontSize: 18 }}>{settings.soundEnabled ? '🔊' : '🔇'}</span>
            <span>SFX {settings.soundEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            className="btn-3d btn-glass"
            style={{ padding: '10px 6px', fontSize: 12, flexDirection: 'column', gap: 4 }}
            onClick={() => onUpdateSettings({ musicEnabled: !settings.musicEnabled })}
          >
            <span style={{ fontSize: 18 }}>{settings.musicEnabled ? '🎵' : '🎵'}</span>
            <span>Music {settings.musicEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            className="btn-3d btn-glass"
            style={{ padding: '10px 6px', fontSize: 12, flexDirection: 'column', gap: 4 }}
            onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
          >
            <span style={{ fontSize: 18 }}>{settings.hapticsEnabled ? '📳' : '📴'}</span>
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
