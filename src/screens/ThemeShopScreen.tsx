import React, { useState } from 'react';
import { soundManager } from '../audio/soundManager';
import { Button } from '../components/Button';
import { BackIcon, CheckBadgeIcon, CoinIcon } from '../components/Icons';
import { ARROW_SKINS, BOARD_THEMES } from '../data/themes';
import { PlayerSaveData } from '../storage/db';

interface ThemeShopScreenProps {
  save: PlayerSaveData;
  onUnlockTheme: (themeId: string, price: number) => void;
  onSelectTheme: (themeId: string) => void;
  onUnlockSkin: (skinId: string, price: number) => void;
  onSelectSkin: (skinId: string) => void;
  onBack: () => void;
}

export const ThemeShopScreen: React.FC<ThemeShopScreenProps> = ({
  save,
  onUnlockTheme,
  onSelectTheme,
  onUnlockSkin,
  onSelectSkin,
  onBack,
}) => {
  const [tab, setTab] = useState<'themes' | 'skins'>('themes');

  const toHex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

  return (
    <div className="screen-enter" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div className="top-bar">
        <button className="icon-circle-btn" onClick={onBack} aria-label="Back">
          <BackIcon />
        </button>
        <h2 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Theme Shop</h2>
        <div className="coin-pill">
          <CoinIcon size={14} />
          <span>{save.coins}</span>
        </div>
      </div>

      <div style={{ padding: '10px 18px 8px' }}>
        <div className="segmented-control">
          <button
            className={`segmented-tab ${tab === 'themes' ? 'active' : ''}`}
            onClick={() => setTab('themes')}
          >
            Board Themes
          </button>
          <button
            className={`segmented-tab ${tab === 'skins' ? 'active' : ''}`}
            onClick={() => setTab('skins')}
          >
            Arrow Skins
          </button>
        </div>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column' }}>
        {tab === 'themes' &&
          BOARD_THEMES.map((theme, idx) => {
            const owned = save.unlockedThemes.includes(theme.id);
            const equipped = save.activeThemeId === theme.id;
            const canAfford = save.coins >= theme.price;

            return (
              <div
                key={theme.id}
                className="hairline-row stagger-item"
                style={{
                  animationDelay: `${idx * 0.04}s`,
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  gap: 12,
                  padding: '16px 4px',
                  cursor: 'default',
                }}
              >
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 12,
                      background: `linear-gradient(135deg, ${theme.bgTop}, ${theme.bgBottom})`,
                      border: `1.5px solid ${toHex(theme.boardBorder)}`,
                      flexShrink: 0,
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div className="font-display" style={{ fontSize: 16, fontWeight: 800 }}>{theme.name}</div>
                    <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>{theme.description}</div>
                  </div>
                </div>

                {equipped ? (
                  <Button fullWidth size="sm" variant="emerald" disabled>
                    <CheckBadgeIcon size={14} color="#000000" />
                    <span>Equipped</span>
                  </Button>
                ) : owned ? (
                  <Button fullWidth size="sm" variant="primary" onClick={() => onSelectTheme(theme.id)}>
                    Equip Theme
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    size="sm"
                    variant="amber"
                    disabled={!canAfford}
                    onClick={() => {
                      soundManager.playCoin();
                      onUnlockTheme(theme.id, theme.price);
                    }}
                  >
                    <span>Unlock for {theme.price}</span>
                    <CoinIcon size={13} />
                  </Button>
                )}
              </div>
            );
          })}

        {tab === 'skins' &&
          ARROW_SKINS.map((skin, idx) => {
            const owned = save.unlockedSkins.includes(skin.id);
            const equipped = save.activeSkinId === skin.id;
            const canAfford = save.coins >= skin.price;

            return (
              <div
                key={skin.id}
                className="hairline-row stagger-item"
                style={{
                  animationDelay: `${idx * 0.04}s`,
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  gap: 10,
                  padding: '16px 4px',
                  cursor: 'default',
                }}
              >
                <div>
                  <div className="font-display" style={{ fontSize: 16, fontWeight: 800 }}>{skin.name}</div>
                  <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>
                    {skin.description}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 7 }}>
                  {skin.palette.slice(0, 6).map((p, i) => (
                    <div
                      key={i}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 999,
                        background: `linear-gradient(180deg, ${toHex(p.highlight)}, ${toHex(p.main)})`,
                        border: `1px solid ${toHex(p.shadow)}`,
                      }}
                    />
                  ))}
                </div>

                {equipped ? (
                  <Button fullWidth size="sm" variant="emerald" disabled>
                    <CheckBadgeIcon size={14} color="#000000" />
                    <span>Equipped</span>
                  </Button>
                ) : owned ? (
                  <Button fullWidth size="sm" variant="primary" onClick={() => onSelectSkin(skin.id)}>
                    Equip Skin
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    size="sm"
                    variant="amber"
                    disabled={!canAfford}
                    onClick={() => {
                      soundManager.playCoin();
                      onUnlockSkin(skin.id, skin.price);
                    }}
                  >
                    <span>Unlock for {skin.price}</span>
                    <CoinIcon size={13} />
                  </Button>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};
