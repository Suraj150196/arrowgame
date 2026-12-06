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
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Settings</h2>
        <div style={{ width: 42 }} />
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          {toggles.map((item, idx) => {
            const active = save.settings[item.key];
            return (
              <div
                key={item.key}
                className="hairline-row stagger-item"
                style={{ animationDelay: `${idx * 0.03}s`, cursor: 'default', padding: '16px 4px' }}
              >
                <div>
                  <div style={{ fontSize: 15, fontWeight: 700 }}>{item.label}</div>
                  <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>{item.desc}</div>
                </div>
                <Button
                  size="sm"
                  variant={active ? 'primary' : 'glass'}
                  onClick={() => onUpdateSettings({ [item.key]: !active })}
                  style={{ minWidth: 64 }}
                >
                  {active ? 'ON' : 'OFF'}
                </Button>
              </div>
            );
          })}
        </div>

        <div style={{ padding: '10px 4px' }}>
          <div className="font-display" style={{ fontSize: 15, fontWeight: 800, marginBottom: 4 }}>Data &amp; Progress</div>
          <div style={{ fontSize: 12, color: '#71717A', marginBottom: 14, lineHeight: 1.5 }}>
            Your infinite level progress, adaptive skill profile, and activity log are saved locally in IndexedDB for offline play.
          </div>

          {!confirmReset ? (
            <Button fullWidth variant="glass" onClick={() => setConfirmReset(true)}>
              Reset All Progress
            </Button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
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

        <div style={{ textAlign: 'center', fontSize: 11, color: '#52525B', marginTop: 4 }}>
          Arrow Escape Ultimate v1.0.0 • Infinite Adaptive Levels
        </div>
      </div>
    </div>
  );
};
