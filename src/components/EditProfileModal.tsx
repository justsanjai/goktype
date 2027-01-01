'use client';

import React, { useState } from 'react';
import { Crown, Terminal, Feather, Sparkles, Ghost, Zap, Keyboard, Award } from 'lucide-react';
import { UserProfile } from '@/types';
import { Modal } from './ui/Modal';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSaveProfile: (updated: UserProfile) => void;
}

export const AVATAR_ICONS = [
  { id: 'crown', label: 'Crown', icon: Crown },
  { id: 'terminal', label: 'Terminal', icon: Terminal },
  { id: 'feather', label: 'Feather', icon: Feather },
  { id: 'sparkle', label: 'Sparkle', icon: Sparkles },
  { id: 'ghost', label: 'Ghost', icon: Ghost },
  { id: 'zap', label: 'Zap', icon: Zap },
  { id: 'keyboard', label: 'Keyboard', icon: Keyboard },
  { id: 'award', label: 'Award', icon: Award },
] as const;

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onSaveProfile,
}) => {
  const [formData, setFormData] = useState<UserProfile>(profile);

  // Reset the form whenever the dialog opens or the saved profile changes.
  const [synced, setSynced] = useState({ profile, isOpen });
  if (synced.profile !== profile || synced.isOpen !== isOpen) {
    setSynced({ profile, isOpen });
    setFormData(profile);
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile(formData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Edit profile"
      subtitle="Only you see this. It stays in your browser."
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-quiet ml-auto">
            Cancel
          </button>
          <button type="submit" form="profile-form" className="btn-primary">
            Save profile
          </button>
        </>
      }
    >
        <form id="profile-form" onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Avatar Selector */}
          <div>
            <label className="block text-sm text-[var(--sub-color)] font-semibold mb-2">
              Picture
            </label>
            <div className="grid grid-cols-4 gap-2">
              {AVATAR_ICONS.map((item) => {
                const IconComponent = item.icon;
                const isSelected = formData.avatar === item.id;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        avatar: item.id as UserProfile['avatar'],
                      }))
                    }
                    className={`flex flex-col items-center justify-center py-3 rounded-2xl border transition-all ${
                      isSelected
                        ? 'bg-[var(--text-color)] text-[var(--bg-color)] border-transparent font-bold'
                        : 'bg-[var(--sub-alt-color)] text-[var(--sub-color)] hover:text-[var(--text-color)] border-[var(--line)] hover:border-[var(--main-color)]/40'
                    }`}
                  >
                    <IconComponent className="w-5 h-5 mb-1" />
                    <span className="text-[13px]">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Username */}
          <div>
            <label className="block text-sm text-[var(--sub-color)] font-semibold mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              maxLength={24}
              value={formData.username}
              onChange={(e) => setFormData((prev) => ({ ...prev, username: e.target.value }))}
              placeholder="e.g. Typist"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] text-sm text-[var(--text-color)] placeholder-[var(--sub-color)]/50 focus:outline-none focus:border-[var(--main-color)] transition-colors"
            />
          </div>

          {/* Bio */}
          <div>
            <label className="block text-sm text-[var(--sub-color)] font-semibold mb-1.5">
              About you
            </label>
            <input
              type="text"
              maxLength={100}
              value={formData.bio}
              onChange={(e) => setFormData((prev) => ({ ...prev, bio: e.target.value }))}
              placeholder="Short bio about your typing journey"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] text-sm text-[var(--text-color)] placeholder-[var(--sub-color)]/50 focus:outline-none focus:border-[var(--main-color)] transition-colors"
            />
          </div>

          {/* Keyboard / Gear */}
          <div>
            <label className="block text-sm text-[var(--sub-color)] font-semibold mb-1.5">
              Your keyboard
            </label>
            <input
              type="text"
              maxLength={60}
              value={formData.keyboard}
              onChange={(e) => setFormData((prev) => ({ ...prev, keyboard: e.target.value }))}
              placeholder="e.g. Vintage Typewriter · Cherry MX Blue"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] text-sm text-[var(--text-color)] placeholder-[var(--sub-color)]/50 focus:outline-none focus:border-[var(--main-color)] transition-colors"
            />
          </div>

          {/* Layout & Goals Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm text-[var(--sub-color)] font-semibold mb-1.5">
                Layout
              </label>
              <select
                value={formData.layout}
                onChange={(e) => setFormData((prev) => ({ ...prev, layout: e.target.value }))}
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface)] text-sm text-[var(--text-color)] focus:outline-none focus:border-[var(--main-color)] transition-colors"
              >
                <option value="QWERTY">QWERTY</option>
                <option value="Dvorak">Dvorak</option>
                <option value="Colemak">Colemak</option>
                <option value="Workman">Workman</option>
                <option value="AZERTY">AZERTY</option>
              </select>
            </div>

            <div>
              <label className="block text-sm text-[var(--sub-color)] font-semibold mb-1.5">
                Speed goal
              </label>
              <input
                type="number"
                min={20}
                max={300}
                value={formData.targetWpm}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    targetWpm: Math.max(1, parseInt(e.target.value) || 100),
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface)] text-sm text-[var(--text-color)] focus:outline-none focus:border-[var(--main-color)] transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm text-[var(--sub-color)] font-semibold mb-1.5">
                Accuracy goal, %
              </label>
              <input
                type="number"
                min={80}
                max={100}
                value={formData.targetAccuracy}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    targetAccuracy: Math.min(100, Math.max(1, parseInt(e.target.value) || 98)),
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--surface)] text-sm text-[var(--text-color)] focus:outline-none focus:border-[var(--main-color)] transition-colors"
              />
            </div>
          </div>
        </form>
    </Modal>
  );
};
