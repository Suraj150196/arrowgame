import React, { useState } from 'react';
import { soundManager } from '../audio/soundManager';
import { Button } from '../components/Button';
import { BackIcon, CoinIcon } from '../components/Icons';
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
        <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Theme Shop</h2>
        <div className="coin-pill">
          <CoinIcon size={15} />
          <span>{save.coins}</span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px 10px' }}>
        <Button variant={tab === 'themes' ? 'primary' : 'glass'} size="sm" onClick={() => setTab('themes')}>
          Board Themes
        </Button>
        <Button variant={tab === 'skins' ? 'primary' : 'glass'} size="sm" onClick={() => setTab('skins')}>
          Arrow Skins
        </Button>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tab === 'themes' &&
          BOARD_THEMES.map((theme) => {
            const owned = save.unlockedThemes.includes(theme.id);
            const equipped = save.activeThemeId === theme.id;
            const canAfford = save.coins >= theme.price;

            return (
              <div key={theme.id} className="glass-card" style={{ padding: 16 }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div
                    style={{
                      width: 54,
                      height: 54,
                      borderRadius: 14,
                      background: `linear-gradient(135deg, ${theme.bgTop}, ${theme.bgBottom})`,
                      border: `2px solid ${toHex(theme.boardBorder)}`,
                      flexShrink: 0,
                      boxShadow: `0 0 16px ${toHex(theme.glowColor)}44`,
                    }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 16, fontWeight: 800 }}>{theme.name}</div>
                    <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2 }}>{theme.description}</div>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  {equipped ? (
                    <Button fullWidth size="sm" variant="emerald" disabled>
                      Equipped ✓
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
                      Unlock for {theme.price} 🪙
                    </Button>
                  )}
                </div>
              </div>
            );
          })}

        {tab === 'skins' &&
          ARROW_SKINS.map((skin) => {
            const owned = save.unlockedSkins.includes(skin.id);
            const equipped = save.activeSkinId === skin.id;
            const canAfford = save.coins >= skin.price;

            return (
              <div key={skin.id} className="glass-card" style={{ padding: 16 }}>
                <div style={{ fontSize: 16, fontWeight: 800 }}>{skin.name}</div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 2, marginBottom: 10 }}>
                  {skin.description}
                </div>

                <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                  {skin.palette.slice(0, 6).map((p, idx) => (
                    <div
                      key={idx}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 8,
                        background: `linear-gradient(180deg, ${toHex(p.highlight)}, ${toHex(p.main)})`,
                        border: `1px solid ${toHex(p.shadow)}`,
                      }}
                    />
                  ))}
                </div>

                {equipped ? (
                  <Button fullWidth size="sm" variant="emerald" disabled>
                    Equipped ✓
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
                    Unlock for {skin.price} 🪙
                  </Button>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
};
