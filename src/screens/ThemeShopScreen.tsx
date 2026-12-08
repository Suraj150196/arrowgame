import React, { useEffect, useRef, useState } from 'react';
import { soundManager } from '../audio/soundManager';
import { Button } from '../components/Button';
import { BackIcon, CheckBadgeIcon, CoinIcon, LockIcon } from '../components/Icons';
import { ARROW_SKINS, BOARD_THEMES, BoardTheme } from '../data/themes';
import { admobService } from '../services/admobService';
import { getCoinAdsWatchedToday, MAX_DAILY_COIN_ADS, PlayerSaveData } from '../storage/db';

interface ThemeShopScreenProps {
  save: PlayerSaveData;
  onUnlockTheme: (themeId: string, price: number) => void;
  onSelectTheme: (themeId: string) => void;
  onUnlockSkin: (skinId: string, price: number) => void;
  onSelectSkin: (skinId: string) => void;
  onEarnCoins?: (coins: number) => void;
  onOpenRewards?: () => void;
  onBack: () => void;
}

export const ThemeShopScreen: React.FC<ThemeShopScreenProps> = ({
  save,
  onUnlockTheme,
  onSelectTheme,
  onUnlockSkin,
  onSelectSkin,
  onEarnCoins,
  onOpenRewards,
  onBack,
}) => {
  const [tab, setTab] = useState<'themes' | 'skins'>('themes');
  const [pendingTheme, setPendingTheme] = useState<BoardTheme | null>(null);
  const [adCountdown, setAdCountdown] = useState<number | null>(null);
  const [adNotice, setAdNotice] = useState<string | null>(null);
  const [insufficientNotice, setInsufficientNotice] = useState<{
    itemName: string;
    price: number;
  } | null>(null);
  const purchaseLockRef = useRef(false);
  const coinAdsUsed = getCoinAdsWatchedToday(save);
  const coinAdsLeft = Math.max(0, MAX_DAILY_COIN_ADS - coinAdsUsed);

  useEffect(() => {
    if (adCountdown === null) return;
    if (adCountdown <= 0) {
      setAdCountdown(null);
      soundManager.playCoin();
      onEarnCoins?.(10);
      setAdNotice('+10 Coins earned from Rewarded Ad!');
      window.setTimeout(() => setAdNotice(null), 2000);
      return;
    }
    const t = window.setTimeout(() => setAdCountdown((c) => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(t);
  }, [adCountdown, onEarnCoins]);

  const handleWatchRewardedCoins = async () => {
    if (coinAdsLeft <= 0 || adCountdown !== null) return;
    soundManager.playButton();
    if (admobService.isNative()) {
      setAdNotice('Loading AdMob Rewarded Ad...');
      const { shown, rewarded, error } = await admobService.showRewarded();
      if (shown) {
        if (rewarded) {
          soundManager.playCoin();
          onEarnCoins?.(10);
          setAdNotice('+10 Coins earned from Rewarded Ad!');
        } else {
          setAdNotice('Watch the full ad to earn +10 Coins!');
        }
      } else {
        setAdNotice(error ?? 'Ad not ready yet. Check internet & try again.');
      }
      window.setTimeout(() => setAdNotice(null), 2500);
      return;
    }
    setAdCountdown(3);
  };

  const toHex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

  const renderThemePreview = (theme: BoardTheme) => {
    const borderHex = toHex(theme.boardBorder);
    const accentHex = toHex(theme.obstacleAccent);
    return (
      <div
        style={{
          width: 64,
          height: 64,
          borderRadius: 14,
          background: `linear-gradient(145deg, ${theme.bgTop}, ${theme.bgBottom})`,
          border: `1.5px solid ${borderHex}`,
          flexShrink: 0,
          overflow: 'hidden',
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {theme.id === 'forest_canopy' && (
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M18 50V38M18 38L10 38L18 24L26 38H18Z" fill="#22C55E" fillOpacity="0.65" />
            <path d="M42 50V34M42 34L31 34L42 16L53 34H42Z" fill="#4ADE80" fillOpacity="0.75" />
            <circle cx="24" cy="16" r="2.2" fill="#86EFAC" />
            <circle cx="50" cy="14" r="1.8" fill="#4ADE80" />
          </svg>
        )}
        {theme.id === 'ocean_abyss' && (
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M8 46C18 40 28 52 38 46C48 40 54 48 60 44V64H8V46Z" fill="#0284C7" fillOpacity="0.45" />
            <circle cx="20" cy="28" r="4" stroke="#38BDF8" strokeWidth="1.5" />
            <circle cx="44" cy="20" r="3" stroke="#BAE6FD" strokeWidth="1.5" />
            <circle cx="32" cy="36" r="2.2" stroke="#22D3EE" strokeWidth="1.4" />
            <path d="M48 52V38M48 44L54 38M48 46L42 40" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          </svg>
        )}
        {theme.id === 'volcano_magma' && (
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M10 56L26 24H38L54 56H10Z" fill="#431407" stroke="#EA580C" strokeWidth="1.5" />
            <path d="M27 24L32 34L37 24" fill="#F97316" />
            <circle cx="24" cy="16" r="2" fill="#FDE047" />
            <circle cx="39" cy="12" r="1.8" fill="#FB923C" />
            <circle cx="32" cy="18" r="1.5" fill="#EF4444" />
          </svg>
        )}
        {theme.id === 'ice_kingdom' && (
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M32 10V54M13 21L51 43M51 21L13 43" stroke="#A5F3FC" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M28 15L32 19L36 15M28 49L32 45L36 49" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="16" cy="14" r="1.8" fill="#FFFFFF" />
            <circle cx="49" cy="50" r="1.6" fill="#67E8F9" />
          </svg>
        )}
        {theme.id === 'cosmic_galaxy' && (
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <circle cx="32" cy="32" r="11" fill="#A855F7" fillOpacity="0.85" />
            <ellipse cx="32" cy="32" rx="22" ry="6" transform="rotate(-22 32 32)" stroke="#F0ABFC" strokeWidth="1.6" />
            <circle cx="14" cy="16" r="1.6" fill="#FFFFFF" />
            <circle cx="50" cy="18" r="1.8" fill="#38BDF8" />
            <circle cx="48" cy="50" r="1.4" fill="#FFFFFF" />
          </svg>
        )}
        {!['forest_canopy', 'ocean_abyss', 'volcano_magma', 'ice_kingdom', 'cosmic_galaxy'].includes(theme.id) && (
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: 6,
              border: `1.5px solid ${accentHex}`,
              background: `${borderHex}55`,
            }}
          />
        )}
      </div>
    );
  };

  const renderSkinPreview = (skin: (typeof ARROW_SKINS)[number]) => {
    const p0 = skin.palette[0];
    const p1 = skin.palette[1] ?? p0;
    const main0 = toHex(p0.main);
    const hi0 = toHex(p0.highlight);
    const sh0 = toHex(p0.shadow);
    const main1 = toHex(p1.main);

    if (skin.style === 'snake') {
      return (
        <svg width="100%" height="62" viewBox="0 0 260 62" fill="none" aria-hidden="true">
          <path d="M16 40C38 40 42 18 68 18C94 18 98 42 126 42C154 42 158 20 186 20C204 20 208 31 222 31" stroke={sh0} strokeWidth="12" strokeLinecap="round" />
          <path d="M16 39C38 39 42 17 68 17C94 17 98 41 126 41C154 41 158 19 186 19C204 19 208 30 222 30" stroke={main0} strokeWidth="9" strokeLinecap="round" />
          <path d="M22 38C40 38 45 17 68 17C91 17 98 40 126 40C152 40 158 19 186 19" stroke={hi0} strokeWidth="2.5" strokeDasharray="5 7" strokeLinecap="round" opacity="0.85" />
          <path d="M214 20L240 30L214 40L219 30L214 20Z" fill={main0} stroke={sh0} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="222" cy="25.5" r="2.3" fill="#FEF08A" />
          <circle cx="222" cy="34.5" r="2.3" fill="#FEF08A" />
          <rect x="221.5" y="24" width="1" height="3" fill="#09090B" />
          <rect x="221.5" y="33" width="1" height="3" fill="#09090B" />
          <path d="M240 30H249M249 30L256 25M249 30L256 35" stroke="#F43F5E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }

    if (skin.style === 'spider') {
      return (
        <svg width="100%" height="62" viewBox="0 0 260 62" fill="none" aria-hidden="true">
          <path d="M20 38H84V20H150V31H214" stroke={sh0} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 37H84V19H150V30H214" stroke={main0} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="182" cy="30" rx="11" ry="8.5" fill={sh0} stroke={main0} strokeWidth="1.5" />
          <circle cx="182" cy="30" r="3.4" fill="#F43F5E" />
          {[
            { ax: 196, kx: 190, ky: 13, fx: 176, fy: 9 },
            { ax: 202, kx: 202, ky: 11, fx: 194, fy: 6 },
            { ax: 207, kx: 214, ky: 13, fx: 222, fy: 8 },
            { ax: 211, kx: 222, ky: 17, fx: 232, fy: 14 },
          ].map((l, i) => (
            <g key={i} stroke={hi0} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <path d={`M${l.ax} 27L${l.kx} ${l.ky}L${l.fx} ${l.fy}`} />
              <path d={`M${l.ax} 33L${l.kx} ${60 - l.ky}L${l.fx} ${60 - l.fy}`} />
            </g>
          ))}
          <circle cx="208" cy="30" r="7" fill={main0} stroke={sh0} strokeWidth="1.5" />
          <path d="M214 23L236 30L214 37Z" fill={main0} />
          <circle cx="220" cy="27.5" r="2" fill="#FFFFFF" />
          <circle cx="220" cy="32.5" r="2" fill="#FFFFFF" />
          <path d="M235 28L243 26M235 32L243 34" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }

    if (skin.style === 'scorpion') {
      return (
        <svg width="100%" height="62" viewBox="0 0 260 62" fill="none" aria-hidden="true">
          <path d="M26 38C18 30 22 14 36 16" stroke={main0} strokeWidth="6" strokeLinecap="round" />
          <circle cx="38" cy="17" r="5" fill="#F43F5E" />
          <path d="M42 15L49 12" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M26 38H92V20H158V31H214" stroke={sh0} strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M26 37H92V19H158V30H214" stroke={main0} strokeWidth="7.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M40 37H84M104 19H146M168 30H204" stroke={sh0} strokeWidth="2.5" strokeDasharray="3 6" />
          {[178, 190, 202].map((x, i) => (
            <g key={i} stroke={sh0} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d={`M${x} 27L${x - 4} 14L${x - 12} 10`} />
              <path d={`M${x} 33L${x - 4} 46L${x - 12} 50`} />
            </g>
          ))}
          <path d="M214 25C224 14 238 14 246 23" stroke={hi0} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M214 35C224 46 238 46 246 37" stroke={hi0} strokeWidth="3.4" strokeLinecap="round" />
          <path d="M214 22L234 30L214 38Z" fill={main0} />
        </svg>
      );
    }

    return (
      <svg width="100%" height="46" viewBox="0 0 260 46" fill="none" aria-hidden="true">
        <path d="M20 32H84V14H154V26H222" stroke={sh0} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M20 31H84V13H154V25H222" stroke={main0} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M214 15L236 25L214 35L220 25L214 15Z" fill={main1} />
      </svg>
    );
  };

  const confirmThemePurchase = () => {
    if (!pendingTheme || purchaseLockRef.current) return;
    if (save.unlockedThemes.includes(pendingTheme.id) || save.coins < pendingTheme.price) {
      setPendingTheme(null);
      return;
    }
    purchaseLockRef.current = true;
    soundManager.playCoin();
    soundManager.playThemePreview(pendingTheme.id);
    onUnlockTheme(pendingTheme.id, pendingTheme.price);
    setPendingTheme(null);
    window.setTimeout(() => {
      purchaseLockRef.current = false;
    }, 300);
  };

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

      <div style={{ padding: '0 18px 8px' }}>
        <div
          className="glass-surface"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '10px 12px',
            borderRadius: 14,
            borderColor: 'rgba(251, 191, 36, 0.3)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#FDE68A' }}>Need More Coins?</div>
            <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
              {adNotice ??
                (coinAdsLeft > 0
                  ? `Watch ad for +10 Coins (${coinAdsLeft}/${MAX_DAILY_COIN_ADS} left today)`
                  : `Daily limit reached (${MAX_DAILY_COIN_ADS}/${MAX_DAILY_COIN_ADS} watched today)`)}
            </div>
          </div>
          <Button
            size="sm"
            variant={coinAdsLeft > 0 ? 'amber' : 'glass'}
            disabled={coinAdsLeft <= 0 || adCountdown !== null}
            onClick={handleWatchRewardedCoins}
          >
            {coinAdsLeft > 0 ? (
              <>
                <span>+10</span>
                <CoinIcon size={12} />
                <span>Ad</span>
              </>
            ) : (
              <span>Limit {MAX_DAILY_COIN_ADS}/{MAX_DAILY_COIN_ADS}</span>
            )}
          </Button>
        </div>
      </div>

      <div className="scroll-area" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        {insufficientNotice && (
          <div
            className="glass-card tab-panel-enter"
            style={{
              padding: '12px 14px',
              marginBottom: 8,
              borderColor: 'rgba(251, 113, 133, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 700, color: '#FB7185' }}>
              Insufficient Coins for {insufficientNotice.itemName}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Required: <strong className="font-mono-num" style={{ color: '#FBBF24' }}>{insufficientNotice.price}</strong> •
              Your balance: <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>{save.coins}</strong> coins
              (need {Math.max(0, insufficientNotice.price - save.coins)} more).
            </div>
            {onOpenRewards && (
              <Button size="sm" variant="glass" onClick={onOpenRewards}>
                Earn Coins in Daily Rewards
              </Button>
            )}
          </div>
        )}

        {tab === 'themes' && (
          <div key="shop-themes" className="tab-panel-enter">
            {BOARD_THEMES.map((theme, idx) => {
            const owned = save.unlockedThemes.includes(theme.id);
            const selected = save.activeThemeId === theme.id;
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
                  {renderThemePreview(theme)}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div className="font-display" style={{ fontSize: 16, fontWeight: 800 }}>{theme.name}</div>
                      {theme.price >= 1000 && (
                        <span
                          style={{
                            fontSize: 9,
                            fontWeight: 800,
                            letterSpacing: '0.12em',
                            padding: '2px 7px',
                            borderRadius: 99,
                            background: 'rgba(251, 191, 36, 0.16)',
                            border: '1px solid rgba(251, 191, 36, 0.4)',
                            color: '#FBBF24',
                          }}
                        >
                          PREMIUM
                        </span>
                      )}
                      {!owned && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, color: '#71717A', fontWeight: 700 }}>
                          <LockIcon size={12} color="#71717A" /> Locked
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#71717A', marginTop: 2, lineHeight: 1.45 }}>{theme.description}</div>
                    {!owned && (
                      <div className="font-mono-num" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: '#FBBF24', marginTop: 4 }}>
                        <span>{theme.price}</span>
                        <CoinIcon size={13} />
                      </div>
                    )}
                  </div>
                </div>

                {selected ? (
                  <Button fullWidth size="sm" variant="emerald" disabled>
                    <CheckBadgeIcon size={14} color="#000000" />
                    <span>Selected</span>
                  </Button>
                ) : owned ? (
                  <Button
                    fullWidth
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      soundManager.playThemePreview(theme.id);
                      onSelectTheme(theme.id);
                    }}
                  >
                    Select Theme
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    size="sm"
                    variant={canAfford ? 'amber' : 'glass'}
                    onClick={() => {
                      if (!canAfford) {
                        setInsufficientNotice({ itemName: theme.name, price: theme.price });
                        return;
                      }
                      setInsufficientNotice(null);
                      setPendingTheme(theme);
                    }}
                  >
                    <span>{canAfford ? `Buy for ${theme.price}` : `Need ${theme.price}`}</span>
                    <CoinIcon size={14} />
                  </Button>
                )}
              </div>
            );
          })}
          </div>
        )}

        {tab === 'skins' && (
          <div key="shop-skins" className="tab-panel-enter">
            {ARROW_SKINS.map((skin, idx) => {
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
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="font-display" style={{ fontSize: 16, fontWeight: 800 }}>{skin.name}</div>
                    {skin.price >= 2000 && (
                      <span
                        style={{
                          fontSize: 9,
                          fontWeight: 800,
                          letterSpacing: '0.12em',
                          padding: '2px 7px',
                          borderRadius: 99,
                          background: 'rgba(251, 191, 36, 0.16)',
                          border: '1px solid rgba(251, 191, 36, 0.4)',
                          color: '#FBBF24',
                        }}
                      >
                        PREMIUM
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: '#71717A', marginTop: 2 }}>
                    {skin.description}
                  </div>
                </div>

                <div
                  style={{
                    borderRadius: 12,
                    background: '#09090C',
                    border: '1px solid rgba(255,255,255,0.08)',
                    padding: '6px 10px',
                  }}
                >
                  {renderSkinPreview(skin)}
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
                    <span>Selected</span>
                  </Button>
                ) : owned ? (
                  <Button fullWidth size="sm" variant="primary" onClick={() => onSelectSkin(skin.id)}>
                    Select Skin
                  </Button>
                ) : (
                  <Button
                    fullWidth
                    size="sm"
                    variant={canAfford ? 'amber' : 'glass'}
                    onClick={() => {
                      if (purchaseLockRef.current) return;
                      if (!canAfford) {
                        setInsufficientNotice({ itemName: skin.name, price: skin.price });
                        return;
                      }
                      purchaseLockRef.current = true;
                      setInsufficientNotice(null);
                      soundManager.playCoin();
                      onUnlockSkin(skin.id, skin.price);
                      window.setTimeout(() => {
                        purchaseLockRef.current = false;
                      }, 300);
                    }}
                  >
                    <span>{canAfford ? `Buy for ${skin.price}` : `Need ${skin.price}`}</span>
                    <CoinIcon size={14} />
                  </Button>
                )}
              </div>
            );
          })}
          </div>
        )}
      </div>

      {/* Web Rewarded Ad Simulation Modal */}
      {adCountdown !== null && (
        <div className="modal-backdrop">
          <div className="mono-panel modal-panel" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#FBBF24', letterSpacing: '0.18em' }}>
              REWARDED AD TEST
            </div>
            <h3 className="font-display" style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>
              Sponsor Break
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: '#A1A1AA' }}>
              Earning <strong style={{ color: '#FBBF24' }}>+10 Coins</strong>...
            </p>
            <div className="font-mono-num" style={{ fontSize: 38, fontWeight: 900, color: '#FFFFFF' }}>
              {adCountdown}s
            </div>
          </div>
        </div>
      )}

      {/* Purchase Confirmation Modal */}
      {pendingTheme && (
        <div className="modal-backdrop">
          <div className="mono-panel modal-panel" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#FBBF24', letterSpacing: '0.18em' }}>
              CONFIRM PURCHASE
            </div>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              {renderThemePreview(pendingTheme)}
            </div>
            <h3 className="font-display" style={{ margin: 0, fontSize: 21, fontWeight: 900 }}>
              {pendingTheme.name}
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: '#A1A1AA', lineHeight: 1.5 }}>
              Unlock permanently for{' '}
              <strong className="font-mono-num" style={{ color: '#FBBF24' }}>{pendingTheme.price}</strong>{' '}
              coins? Your remaining balance will be{' '}
              <strong className="font-mono-num" style={{ color: '#FFFFFF' }}>
                {Math.max(0, save.coins - pendingTheme.price)}
              </strong>{' '}
              coins.
            </p>
            <Button fullWidth size="md" variant="amber" onClick={confirmThemePurchase}>
              <span>Confirm Buy ({pendingTheme.price}</span>
              <CoinIcon size={14} />
              <span>)</span>
            </Button>
            <Button fullWidth size="sm" variant="glass" onClick={() => setPendingTheme(null)}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
