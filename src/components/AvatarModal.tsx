import React, { useRef, useState } from 'react';
import { soundManager } from '../audio/soundManager';
import { AVATARS, AvatarDef } from '../data/avatars';
import { PlayerSaveData } from '../storage/db';
import { AvatarBadge } from './AvatarBadge';
import { Button } from './Button';
import { CheckBadgeIcon, CoinIcon, LockIcon } from './Icons';

interface AvatarModalProps {
  save: PlayerSaveData;
  onUnlockAvatar: (avatarId: string, price: number) => void;
  onSelectAvatar: (avatarId: string) => void;
  onOpenRewards?: () => void;
  onClose: () => void;
}

export const AvatarModal: React.FC<AvatarModalProps> = ({
  save,
  onUnlockAvatar,
  onSelectAvatar,
  onOpenRewards,
  onClose,
}) => {
  const [pendingAvatar, setPendingAvatar] = useState<AvatarDef | null>(null);
  const [insufficientMsg, setInsufficientMsg] = useState<string | null>(null);
  const purchaseLockRef = useRef(false);

  const unlocked = save.unlockedAvatars ?? ['arrow_scout', 'prism_pilot'];
  const activeId = save.activeAvatarId ?? 'arrow_scout';

  const handleConfirmPurchase = () => {
    if (!pendingAvatar || purchaseLockRef.current) return;
    if (unlocked.includes(pendingAvatar.id)) {
      setPendingAvatar(null);
      return;
    }
    if (save.coins < pendingAvatar.price) {
      setInsufficientMsg(
        `You need ${pendingAvatar.price - save.coins} more coins to unlock ${pendingAvatar.name}. Current balance: ${save.coins} coins.`
      );
      setPendingAvatar(null);
      return;
    }
    purchaseLockRef.current = true;
    soundManager.playCoin();
    onUnlockAvatar(pendingAvatar.id, pendingAvatar.price);
    setPendingAvatar(null);
    setInsufficientMsg(null);
    window.setTimeout(() => {
      purchaseLockRef.current = false;
    }, 300);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="mono-panel modal-panel"
        style={{ maxWidth: 420, maxHeight: '86dvh', display: 'flex', flexDirection: 'column', gap: 14, padding: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div>
            <h3 className="font-display" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
              Choose Avatar
            </h3>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
              Free &amp; coin-unlockable identities
            </div>
          </div>
          <div className="coin-pill">
            <CoinIcon size={14} />
            <span>{save.coins}</span>
          </div>
        </div>

        {insufficientMsg && (
          <div
            className="glass-card"
            style={{
              padding: '10px 12px',
              borderColor: 'rgba(251, 113, 133, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 12, color: '#FB7185', fontWeight: 700, lineHeight: 1.4 }}>
              {insufficientMsg}
            </div>
            {onOpenRewards && (
              <Button
                size="sm"
                variant="glass"
                onClick={() => {
                  onClose();
                  onOpenRewards();
                }}
              >
                Earn Coins in Daily Rewards
              </Button>
            )}
          </div>
        )}

        {pendingAvatar ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '10px 4px', textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#FBBF24', letterSpacing: '0.16em' }}>
              CONFIRM AVATAR UNLOCK
            </div>
            <AvatarBadge avatarId={pendingAvatar.id} size={74} />
            <div>
              <div className="font-display" style={{ fontSize: 20, fontWeight: 900 }}>{pendingAvatar.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{pendingAvatar.title}</div>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Unlock for <strong className="font-mono-num" style={{ color: '#FBBF24' }}>{pendingAvatar.price}</strong> coins?
              Remaining balance: <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>{Math.max(0, save.coins - pendingAvatar.price)}</strong> coins.
            </p>
            <Button fullWidth size="md" variant="amber" onClick={handleConfirmPurchase}>
              <span>Confirm Buy ({pendingAvatar.price}</span>
              <CoinIcon size={14} />
              <span>)</span>
            </Button>
            <Button fullWidth size="sm" variant="glass" onClick={() => setPendingAvatar(null)}>
              Cancel
            </Button>
          </div>
        ) : (
          <div
            style={{
              overflowY: 'auto',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 10,
              paddingRight: 2,
            }}
          >
            {AVATARS.map((av) => {
              const isOwned = av.price === 0 || unlocked.includes(av.id);
              const isEquipped = activeId === av.id;
              const canAfford = save.coins >= av.price;

              return (
                <div
                  key={av.id}
                  className="glass-card"
                  style={{
                    padding: '12px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    textAlign: 'center',
                    borderColor: isEquipped ? 'var(--theme-accent)' : undefined,
                  }}
                >
                  <div style={{ position: 'relative' }}>
                    <AvatarBadge avatarId={av.id} size={56} />
                    {!isOwned && (
                      <div
                        style={{
                          position: 'absolute',
                          right: -4,
                          bottom: -2,
                          width: 22,
                          height: 22,
                          borderRadius: '50%',
                          background: '#09090B',
                          border: '1px solid rgba(255,255,255,0.2)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <LockIcon size={11} color="#FBBF24" />
                      </div>
                    )}
                  </div>

                  <div>
                    <div className="font-display" style={{ fontSize: 13, fontWeight: 800 }}>{av.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 1 }}>
                      {av.price === 0 ? 'Free' : isOwned ? 'Owned' : `${av.price} coins`}
                    </div>
                  </div>

                  {isEquipped ? (
                    <Button fullWidth size="sm" variant="emerald" disabled style={{ minHeight: 36, fontSize: 12 }}>
                      <CheckBadgeIcon size={13} color="#000000" />
                      <span>Equipped</span>
                    </Button>
                  ) : isOwned ? (
                    <Button
                      fullWidth
                      size="sm"
                      variant="primary"
                      style={{ minHeight: 36, fontSize: 12 }}
                      onClick={() => onSelectAvatar(av.id)}
                    >
                      Equip
                    </Button>
                  ) : (
                    <Button
                      fullWidth
                      size="sm"
                      variant={canAfford ? 'amber' : 'glass'}
                      style={{ minHeight: 36, fontSize: 12 }}
                      onClick={() => {
                        if (!canAfford) {
                          setInsufficientMsg(
                            `Not enough coins for ${av.name}. Need ${av.price} coins (Balance: ${save.coins}).`
                          );
                          return;
                        }
                        setInsufficientMsg(null);
                        setPendingAvatar(av);
                      }}
                    >
                      <span>Unlock {av.price}</span>
                      <CoinIcon size={12} />
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!pendingAvatar && (
          <Button fullWidth size="sm" variant="glass" onClick={onClose}>
            Done
          </Button>
        )}
      </div>
    </div>
  );
};
