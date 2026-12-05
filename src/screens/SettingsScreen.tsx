import React, { useState } from 'react';
import { Button } from '../components/Button';
import { BackIcon } from '../components/Icons';
import { PlayerSaveData } from '../storage/db';

interface SettingsScreenProps {
  save: PlayerSaveData;
  onUpdateSettings: (partial: Partial<PlayerSaveData['settings']>) => void;
  onResetProgress: () => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  save,
  onUpdateSettings,
  onResetProgress,
  onBack,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const toggles: Array<{
    key: keyof PlayerSaveData['settings'];
    label: string;
    desc: string;
  }> = [
    { key: 'soundEnabled', label: 'Sound Effects', desc: 'Arrow slides, impacts, and UI chimes' },
    { key: 'musicEnabled', label: 'Background Music', desc: 'Ambient puzzle synthesizer' },
    { key: 'hapticsEnabled', label: 'Vibration & Haptics', desc: 'Tactile feedback on mobile' },
    {
      key: 'highQualityEffects',
      label: 'High-Quality Particles',
      desc: 'Disable on older devices to save battery',
    },
  ];

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Settings</h2>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {toggles.map((item) => {
          const active = save.settings[item.key];
          return (
            <div
              key={item.key}
              className="glass-card"
              style={{
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>{item.label}</div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>{item.desc}</div>
              </div>
              <Button
                size="sm"
                variant={active ? 'emerald' : 'glass'}
                onClick={() => onUpdateSettings({ [item.key]: !active })}
                style={{ minWidth: 64 }}
              >
                {active ? 'ON' : 'OFF'}
              </Button>
            </div>
          );
        })}

        <div className="glass-card" style={{ padding: 16, marginTop: 10 }}>
          <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Data &amp; Progress</div>
          <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 14 }}>
            All 500 levels and your progress are saved locally in IndexedDB for offline play.
          </div>

          {!confirmReset ? (
            <Button fullWidth variant="glass" onClick={() => setConfirmReset(true)}>
              Reset All Progress
            </Button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 13, color: '#FB7185', fontWeight: 700, textAlign: 'center' }}>
                Are you sure? This clears all stars, coins, and unlocked levels.
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <Button variant="glass" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
                <Button
                  variant="amber"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetProgress();
                  }}
                >
                  Confirm Reset
                </Button>
              </div>
            </div>
          )}
        </div>

        <div style={{ textAlign: 'center', fontSize: 12, color: '#64748B', marginTop: 8 }}>
          Arrow Escape Ultimate v1.0.0 • 500 Verified Levels
        </div>
      </div>
    </div>
  );
};
