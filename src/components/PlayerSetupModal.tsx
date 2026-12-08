import React, { useState } from 'react';
import { AVATARS } from '../data/avatars';
import { AvatarBadge } from './AvatarBadge';
import { Button } from './Button';
import { CheckBadgeIcon, PlayIcon } from './Icons';

interface PlayerSetupModalProps {
  initialName: string;
  initialAvatarId: string;
  onConfirm: (name: string, avatarId: string) => void;
}

export const PlayerSetupModal: React.FC<PlayerSetupModalProps> = ({
  initialName,
  initialAvatarId,
  onConfirm,
}) => {
  const freeAvatars = AVATARS.filter((a) => a.price === 0);
  const [name, setName] = useState(initialName === 'Player #001' ? '' : initialName);
  const [selectedAvatarId, setSelectedAvatarId] = useState(
    freeAvatars.some((a) => a.id === initialAvatarId) ? initialAvatarId : freeAvatars[0].id
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm(name.trim() || 'Player #001', selectedAvatarId);
  };

  return (
    <div className="modal-backdrop">
      <form
        onSubmit={handleSubmit}
        className="mono-panel modal-panel"
        style={{
          maxWidth: 400,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          padding: 22,
        }}
      >
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: '0.2em',
              color: 'var(--theme-accent)',
              marginBottom: 4,
            }}
          >
            PLAYER PROFILE SETUP
          </div>
          <h3 className="font-display" style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>
            Personalize Your Identity
          </h3>
          <p style={{ margin: '6px 0 0', fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            Add your name and pick your starter avatar before entering Level 1.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <label
            htmlFor="setup-player-name"
            style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.06em' }}
          >
            PLAYER NAME
          </label>
          <input
            id="setup-player-name"
            type="text"
            maxLength={22}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Player #001"
            autoFocus
            style={{
              width: '100%',
              padding: '11px 14px',
              borderRadius: 12,
              border: '1px solid var(--theme-glass-border)',
              background: 'rgba(0, 0, 0, 0.35)',
              color: '#FFFFFF',
              fontSize: 15,
              fontWeight: 700,
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: '0.06em' }}>
            CHOOSE STARTER AVATAR (FREE)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {freeAvatars.map((av, idx) => {
              const selected = selectedAvatarId === av.id;
              return (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setSelectedAvatarId(av.id)}
                  className="glass-card"
                  style={{
                    position: 'relative',
                    padding: '14px 10px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 8,
                    cursor: 'pointer',
                    borderColor: selected ? 'var(--theme-accent)' : 'var(--theme-glass-border)',
                    background: selected ? 'rgba(var(--theme-accent-rgb), 0.14)' : undefined,
                  }}
                >
                  {selected && (
                    <span style={{ position: 'absolute', top: 8, right: 8 }}>
                      <CheckBadgeIcon size={16} color="var(--theme-accent)" />
                    </span>
                  )}
                  <AvatarBadge avatarId={av.id} size={58} />
                  <div style={{ textAlign: 'center' }}>
                    <div className="font-display" style={{ fontSize: 13, fontWeight: 800, color: '#FFFFFF' }}>
                      {av.name}
                    </div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--theme-accent)', marginTop: 2 }}>
                      {idx === 0 ? 'Default' : 'Free Bonus'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <Button type="submit" fullWidth size="lg" variant="primary">
          <PlayIcon size={18} />
          <span>Start Level 1</span>
        </Button>
      </form>
    </div>
  );
};
