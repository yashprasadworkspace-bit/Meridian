'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CornerDownLeft,
  Gamepad2,
  Hash,
  Search,
  Settings,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { filterQuickJumpItems, type QuickJumpItem } from '@/src/lib/quick-jump';

export interface QuickSwitcherModalProps {
  items: QuickJumpItem[];
  onSelect: (item: QuickJumpItem) => void;
  onClose: () => void;
}

const GROUP_ORDER: readonly QuickJumpItem['group'][] = [
  'Rooms',
  'Direct Messages',
  'Arcade',
  'Actions',
];

function getGroupIcon(group: QuickJumpItem['group']) {
  if (group === 'Rooms') return Hash;
  if (group === 'Direct Messages') return UserIcon;
  if (group === 'Arcade') return Gamepad2;
  return Settings;
}

export function QuickSwitcherModal({
  items,
  onSelect,
  onClose,
}: QuickSwitcherModalProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => filterQuickJumpItems(items, query), [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    inputRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setSelectedIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (event.key === 'Enter' && filtered[selectedIndex]) {
        event.preventDefault();
        onSelect(filtered[selectedIndex]);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filtered, onClose, onSelect, selectedIndex]);

  const grouped = useMemo(() => {
    const map = new Map<QuickJumpItem['group'], QuickJumpItem[]>();
    for (const item of filtered) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return GROUP_ORDER.map((group) => ({ group, entries: map.get(group) ?? [] })).filter(
      (section) => section.entries.length > 0
    );
  }, [filtered]);

  let flatCursor = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick switcher"
      onClick={onClose}
      className="mrdn-backdrop-in fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[14vh] backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="mrdn-modal-in mrdn-gpu w-full max-w-[520px] overflow-hidden rounded-2xl border border-white/[0.07] border-t-white/[0.12] bg-[#0a0a0f]/95 shadow-[0_32px_96px_-16px_rgba(0,0,0,0.92)] backdrop-blur-xl"
      >
        <div className="flex h-12 items-center gap-2.5 border-b border-white/[0.07] px-4">
          <Search className="h-4 w-4 shrink-0 text-white/40" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to room, DM, game, or setting..."
            className="flex-1 bg-transparent text-base text-white/95 outline-none placeholder:text-white/40 md:text-[13.5px]"
          />
          <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-white/40">
            Esc
          </kbd>
        </div>

        <div className="meridian-scroll max-h-[320px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Sparkles className="mb-2 h-4 w-4 text-white/30" />
              <p className="text-[12.5px] text-white/60">
                No matches for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/40">
                Try a room name, user, or &ldquo;Settings&rdquo;.
              </p>
            </div>
          ) : (
            grouped.map((section) => {
              const Icon = getGroupIcon(section.group);
              return (
                <div key={section.group} className="mb-2 last:mb-0">
                  <p className="px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">
                    {section.group}
                  </p>
                  <div className="space-y-0.5">
                    {section.entries.map((item) => {
                      flatCursor += 1;
                      const currentIdx = flatCursor;
                      const isActive = currentIdx === selectedIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onMouseEnter={() => setSelectedIndex(currentIdx)}
                          onClick={() => {
                            onSelect(item);
                            onClose();
                          }}
                          className={`flex h-9 w-full items-center justify-between gap-3 rounded-lg px-2.5 text-left transition-colors ${
                            isActive
                              ? 'bg-white/[0.08] text-white/95'
                              : 'text-white/60 hover:bg-white/[0.05] hover:text-white/95'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon className="h-3.5 w-3.5 shrink-0 text-white/40" />
                            <span className="truncate text-[13px] font-medium">{item.label}</span>
                          </span>
                          <span className="flex shrink-0 items-center gap-2">
                            {item.subtitle && (
                              <span className="font-mono text-[10px] tabular-nums text-white/40">
                                {item.subtitle}
                              </span>
                            )}
                            {isActive && (
                              <CornerDownLeft className="h-3 w-3 text-white/40" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.07] px-4 py-2 font-mono text-[10px] text-white/40">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1 py-0.5 text-[9.5px]">
                ↑↓
              </kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="rounded border border-white/[0.08] bg-white/[0.04] px-1 py-0.5 text-[9.5px]">
                Enter
              </kbd>
              Open
            </span>
          </div>
          <span>Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}
