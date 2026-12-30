'use client';

import { useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ClipboardPaste,
  ListChecks,
  Play,
  Plus,
  Trash2,
  Trophy,
  Tv,
} from 'lucide-react';
import type {
  ChecklistItem,
  ScoreboardEntry,
  WatchQueueItem,
} from '@/src/lib/meridian-chat-data';
import { formatExactDateTime, formatExactTime } from '@/src/lib/date';

export type RoomSpaceTab = 'queue' | 'checklist' | 'scoreboard';

interface RoomSpacesPanelProps {
  tab: RoomSpaceTab;
  onTabChange: (tab: RoomSpaceTab) => void;
  watchQueue: WatchQueueItem[];
  onAddQueueItem: (title: string, url: string) => void;
  onMoveQueueItem: (id: string, dir: -1 | 1) => void;
  onRemoveQueueItem: (id: string) => void;
  onOpenWatchTogether: () => void;
  checklist: ChecklistItem[];
  onAddChecklistItem: (text: string) => void;
  onToggleChecklistItem: (id: string) => void;
  onRemoveChecklistItem: (id: string) => void;
  scoreboard: ScoreboardEntry[];
  onPlayGame: () => void;
}

const SPACE_TABS: { id: RoomSpaceTab; label: string; icon: typeof Tv }[] = [
  { id: 'queue', label: 'Queue', icon: Tv },
  { id: 'checklist', label: 'Checklist', icon: ListChecks },
  { id: 'scoreboard', label: 'Scores', icon: Trophy },
];

export function RoomSpacesPanel({
  tab,
  onTabChange,
  watchQueue,
  onAddQueueItem,
  onMoveQueueItem,
  onRemoveQueueItem,
  onOpenWatchTogether,
  checklist,
  onAddChecklistItem,
  onToggleChecklistItem,
  onRemoveChecklistItem,
  scoreboard,
  onPlayGame,
}: RoomSpacesPanelProps) {
  const [queueTitle, setQueueTitle] = useState('');
  const [queueUrl, setQueueUrl] = useState('');
  const [checkDraft, setCheckDraft] = useState('');
  const queueTitleInputRef = useRef<HTMLInputElement | null>(null);
  const queueUrlInputRef = useRef<HTMLInputElement | null>(null);

  const handlePasteYouTubeUrl = async () => {
    try {
      const clipboardText = await navigator.clipboard?.readText?.();
      const trimmed = clipboardText?.trim() ?? '';
      if (trimmed) {
        setQueueUrl(trimmed);
        if (!queueTitle.trim()) {
          queueTitleInputRef.current?.focus();
        } else {
          queueUrlInputRef.current?.focus();
        }
        return;
      }
    } catch {
      // Clipboard access denied or unavailable; focus URL input directly
    }
    queueUrlInputRef.current?.focus();
  };

  const handleQueueSubmit = (e: FormEvent) => {
    e.preventDefault();
    const title = queueTitle.trim();
    if (!title) return;
    onAddQueueItem(
      title,
      queueUrl.trim()
    );
    setQueueTitle('');
    setQueueUrl('');
  };

  const handleChecklistSubmit = (e: FormEvent) => {
    e.preventDefault();
    const text = checkDraft.trim();
    if (!text) return;
    onAddChecklistItem(text);
    setCheckDraft('');
  };

  const doneCount = checklist.filter((i) => i.done).length;
  const sortedScores = [...scoreboard].sort((a, b) => b.wins - a.wins || a.losses - b.losses);

  const activeTabIndex = Math.max(
    0,
    SPACE_TABS.findIndex((t) => t.id === tab)
  );

  return (
    <div className="rounded-2xl border border-[#161e2f]/[0.08] bg-white/65 p-3 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]">
      <div
        role="tablist"
        aria-label="Room spaces"
        className="relative mb-3 grid grid-cols-3 rounded-xl border border-[#161e2f]/[0.08] bg-[#161e2f]/[0.06] p-1 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#2B343B]"
      >
        <span
          aria-hidden="true"
          style={{ transform: `translate3d(${activeTabIndex * 100}%, 0, 0)` }}
          className="mrdn-slide-pill pointer-events-none absolute bottom-1 left-1 top-1 z-0 w-[calc((100%-8px)/3)] rounded-lg bg-[#161e2f] shadow-sm dark:bg-[#B6B0A4]"
        />
        {SPACE_TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(id)}
              className={`relative z-10 inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-[11.5px] font-semibold transition-colors duration-200 ${
                active
                  ? 'text-white dark:text-[#1B1E23]'
                  : 'text-[#384358] hover:text-[#161e2f] dark:text-[#B6B0A4]/75 dark:hover:text-[#F2F0EC]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'queue' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-[11.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
              Watch Queue{' '}
              <span className="font-mono font-normal text-[#384358] dark:text-[#B6B0A4]">
                ({watchQueue.length})
              </span>
            </p>
            <button
              type="button"
              onClick={onOpenWatchTogether}
              className="inline-flex items-center gap-1 rounded-full border border-[#ffa586]/50 bg-[#ffa586]/25 px-2.5 py-1 text-[10.5px] font-semibold text-[#541a2e] transition-colors hover:bg-[#ffa586]/40 dark:border-[#B6B0A4]/30 dark:bg-[#525E66]/55 dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/75"
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              <span>Open Player</span>
            </button>
          </div>

          <div className="space-y-1.5 pb-16">
            {watchQueue.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-[#161e2f]/12 bg-white/40 px-3 py-4 text-center dark:border-white/[0.08] dark:bg-[#1B1E23]/45">
                <p className="text-[11.5px] leading-snug text-[#384358] dark:text-[#B6B0A4]">
                  Queue is empty
                </p>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={onOpenWatchTogether}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#161e2f] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#242f49] active:scale-[0.97] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>Open Player</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handlePasteYouTubeUrl()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#161e2f]/[0.1] bg-white px-3 text-[11px] font-semibold text-[#161e2f] transition-colors hover:bg-[#161e2f]/[0.05] active:scale-[0.97] dark:border-white/[0.1] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:hover:bg-[#525E66]/60"
                  >
                    <ClipboardPaste className="h-3.5 w-3.5" />
                    <span>Paste URL</span>
                  </button>
                </div>
              </div>
            ) : (
              watchQueue.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl border border-[#161e2f]/[0.08] bg-white/65 px-2.5 py-2 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]"
                >
                  <span className="font-mono text-[10.5px] tabular-nums text-[#384358] dark:text-[#B6B0A4]">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium text-[#161e2f] dark:text-[#F2F0EC]">
                      {item.title}
                    </p>
                    <p className="truncate text-[10.5px] text-[#384358] dark:text-[#B6B0A4]">
                      Added by {item.addedBy}
                      {item.timestamp && (
                        <time
                          className="ml-1.5"
                          dateTime={item.timestamp}
                          title={formatExactDateTime(item.timestamp)}
                        >
                          · {formatExactTime(item.timestamp)}
                        </time>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => onMoveQueueItem(item.id, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${item.title} up`}
                      className="flex h-6 w-6 items-center justify-center rounded-md text-[#384358] hover:bg-[#161e2f]/[0.06] hover:text-[#161e2f] disabled:opacity-30 dark:text-[#B6B0A4] dark:hover:bg-white/[0.08] dark:hover:text-[#F2F0EC]"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveQueueItem(item.id, 1)}
                      disabled={idx === watchQueue.length - 1}
                      aria-label={`Move ${item.title} down`}
                      className="flex h-6 w-6 items-center justify-center rounded-md text-[#384358] hover:bg-[#161e2f]/[0.06] hover:text-[#161e2f] disabled:opacity-30 dark:text-[#B6B0A4] dark:hover:bg-white/[0.08] dark:hover:text-[#F2F0EC]"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveQueueItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="flex h-6 w-6 items-center justify-center rounded-md text-[#384358] hover:bg-[#161e2f]/[0.06] hover:text-[#b51a2b] dark:text-[#B6B0A4] dark:hover:bg-white/[0.08] dark:hover:text-[#F43F5E]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleQueueSubmit} className="space-y-1.5 pt-0.5">
            <input
              ref={queueTitleInputRef}
              type="text"
              value={queueTitle}
              onChange={(e) => setQueueTitle(e.target.value)}
              placeholder="Video title..."
              className="h-8 w-full rounded-xl border border-[#161e2f]/[0.08] bg-white/70 px-2.5 text-[12px] text-[#161e2f] outline-none backdrop-blur-md placeholder:text-[#384358]/70 focus:border-[#541a2e]/50 dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/60"
            />
            <div className="flex gap-1.5">
              <input
                ref={queueUrlInputRef}
                type="url"
                value={queueUrl}
                onChange={(e) => setQueueUrl(e.target.value)}
                placeholder="YouTube URL (optional)"
                className="h-8 min-w-0 flex-1 rounded-xl border border-[#161e2f]/[0.08] bg-white/70 px-2.5 text-[11.5px] text-[#161e2f] outline-none backdrop-blur-md placeholder:text-[#384358]/70 focus:border-[#541a2e]/50 dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/60"
              />
              <button
                type="submit"
                disabled={!queueTitle.trim()}
                aria-label="Add to watch queue"
                className="flex h-8 shrink-0 items-center justify-center gap-1 rounded-xl bg-[#161e2f] px-2.5 text-[11.5px] font-semibold text-white disabled:opacity-40 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'checklist' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-[11.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
              Shared Checklist
            </p>
            <span className="rounded-full bg-[#059669]/10 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#059669] dark:bg-[#10B981]/15 dark:text-[#10B981]">
              {doneCount} / {checklist.length} done
            </span>
          </div>

          <div className="space-y-1.5">
            {checklist.length === 0 ? (
              <p className="py-3 text-center text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                No items yet.
              </p>
            ) : (
              checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-2 rounded-xl border border-[#161e2f]/[0.08] bg-white/65 px-2.5 py-2 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]"
                >
                  <button
                    type="button"
                    onClick={() => onToggleChecklistItem(item.id)}
                    aria-label={item.done ? `Uncheck ${item.text}` : `Check ${item.text}`}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      item.done
                        ? 'border-[#059669] bg-[#059669] text-white dark:border-[#10B981] dark:bg-[#10B981] dark:text-[#1B1E23]'
                        : 'border-[#161e2f]/25 bg-transparent hover:border-[#161e2f]/50 dark:border-[#B6B0A4]/35 dark:hover:border-[#B6B0A4]/65'
                    }`}
                  >
                    {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-[12px] ${
                        item.done
                          ? 'text-[#384358] line-through dark:text-[#B6B0A4]/65'
                          : 'text-[#161e2f] dark:text-[#F2F0EC]'
                      }`}
                    >
                      {item.text}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveChecklistItem(item.id)}
                    aria-label={`Delete ${item.text}`}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#384358] hover:bg-[#161e2f]/[0.06] hover:text-[#b51a2b] dark:text-[#B6B0A4] dark:hover:bg-white/[0.08] dark:hover:text-[#F43F5E]"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleChecklistSubmit} className="flex gap-1.5 pt-0.5">
            <input
              type="text"
              value={checkDraft}
              onChange={(e) => setCheckDraft(e.target.value)}
              placeholder="Add shared item..."
              className="h-8 min-w-0 flex-1 rounded-xl border border-[#161e2f]/[0.08] bg-white/70 px-2.5 text-[12px] text-[#161e2f] outline-none backdrop-blur-md placeholder:text-[#384358]/70 focus:border-[#541a2e]/50 dark:border-white/[0.08] dark:bg-[#2B343B] dark:text-[#F2F0EC] dark:placeholder:text-[#B6B0A4]/60 dark:focus:border-[#B6B0A4]/60"
            />
            <button
              type="submit"
              disabled={!checkDraft.trim()}
              aria-label="Add checklist item"
              className="flex h-8 shrink-0 items-center justify-center rounded-xl bg-[#161e2f] px-2.5 text-[11.5px] font-semibold text-white disabled:opacity-40 dark:bg-[#B6B0A4] dark:text-[#1B1E23]"
            >
              Add
            </button>
          </form>
        </div>
      )}

      {tab === 'scoreboard' && (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-[11.5px] font-semibold text-[#161e2f] dark:text-[#F2F0EC]">
              Game Scoreboard
            </p>
            <button
              type="button"
              onClick={onPlayGame}
              className="rounded-full bg-[#161e2f] px-2.5 py-1 text-[10.5px] font-semibold text-white transition-colors hover:bg-[#242f49] dark:bg-[#B6B0A4] dark:text-[#1B1E23] dark:hover:bg-[#c7c1b6]"
            >
              Play Game
            </button>
          </div>

          <div className="space-y-1.5">
            {sortedScores.length === 0 ? (
              <p className="py-3 text-center text-[11.5px] text-[#384358] dark:text-[#B6B0A4]">
                No scores yet
              </p>
            ) : sortedScores.map((entry, idx) => (
              <div
                key={entry.id}
                className="flex items-center justify-between rounded-xl border border-[#161e2f]/[0.08] bg-white/65 px-3 py-2 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#2B343B]"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`w-4 font-mono text-[11px] font-bold tabular-nums ${
                      idx === 0
                        ? 'text-[#541a2e] dark:text-[#B6B0A4]'
                        : 'text-[#384358] dark:text-[#B6B0A4]/70'
                    }`}
                  >
                    #{idx + 1}
                  </span>
                  <span className="truncate text-[12.5px] font-medium text-[#161e2f] dark:text-[#F2F0EC]">
                    {entry.name}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[11.5px] tabular-nums text-[#384358] dark:text-[#B6B0A4]">
                  <span className="font-semibold text-[#059669] dark:text-[#10B981]">
                    {entry.wins}W
                  </span>
                  {' · '}
                  <span className="text-[#384358] dark:text-[#B6B0A4]/75">{entry.losses}L</span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
