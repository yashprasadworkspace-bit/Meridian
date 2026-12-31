import { FirebaseError } from 'firebase/app';
import type { User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type DocumentData,
  type QueryDocumentSnapshot,
  type Unsubscribe,
} from 'firebase/firestore';
import { formatSmartDate } from '@/src/lib/date';
import { db } from '@/src/lib/firebase';
import { getMonogramInitials } from '@/src/components/MonogramBadge';
import type {
  ConversationItem,
  DirectMessage,
  ReactionPill,
  WatchQueueItem,
} from '@/src/lib/meridian-chat-data';

export type ConversationType = 'dm' | 'room' | 'group' | 'community';

export interface UserProfileDocument {
  uid: string;
  displayName: string;
  handle: string;
  photoURL: string | null;
  status: string;
  createdAt?: unknown;
}

interface ConversationDocument extends DocumentData {
  members: string[];
  type: ConversationType;
  title: string;
  lastMessage?: string;
  lastMessageSenderId?: string;
  updatedAt?: unknown;
}

interface MessageWrite {
  senderId: string;
  senderName: string;
  text: string;
  replyTo?: DirectMessage['replyTo'];
  isAiCoHost?: boolean;
  aiPrompt?: string;
}

interface QueueWrite {
  title: string;
  url: string;
  addedBy: string;
}

function timestampToIso(value: unknown): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  ) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  return typeof value === 'string' ? value : '';
}

function conversationFromSnapshot(
  snapshot: QueryDocumentSnapshot<DocumentData>,
  currentUserId: string
): ConversationItem {
  const data = snapshot.data({ serverTimestamps: 'estimate' }) as ConversationDocument;
  const updatedAt = timestampToIso(data.updatedAt);
  const type = data.type;
  const title = typeof data.title === 'string' ? data.title : 'Conversation';
  const categories: ConversationItem['category'] =
    type === 'dm'
      ? ['dms']
      : type === 'room'
        ? ['rooms']
        : type === 'community'
          ? ['communities']
          : ['groups'];

  return {
    id: snapshot.id,
    name: title,
    initials: getMonogramInitials(title),
    tone: type === 'room' ? 'amber' : 'slate',
    memberListSubtitle: type === 'dm' ? 'Direct message' : `${data.members?.length ?? 1} members`,
    isOnline: false,
    isRoom: type === 'room',
    isGroup: type === 'group' || type === 'community',
    isCommunity: type === 'community',
    memberCount: data.members?.length ?? 1,
    category: categories,
    isFavorite: false,
    isMuted: false,
    lastMessageSender: data.lastMessageSenderId,
    lastMessage: data.lastMessage?.trim() || 'No messages yet',
    lastMessageOutgoing: data.lastMessageSenderId === currentUserId,
    lastMessageRead: false,
    timeLabel: updatedAt ? formatSmartDate(updatedAt) : '',
    unreadCount: 0,
    sharedMediaCount: 0,
  };
}

function messageFromSnapshot(
  snapshot: QueryDocumentSnapshot<DocumentData>,
  conversationId: string,
  currentUserId: string
): DirectMessage {
  const data = snapshot.data({ serverTimestamps: 'estimate' });
  const senderId = typeof data.senderId === 'string' ? data.senderId : '';
  const isAiCoHost = data.isAiCoHost === true;
  const rawReactions = Array.isArray(data.reactions) ? data.reactions : [];
  const reactionCounts = new Map<string, { count: number; reacted: boolean }>();

  for (const reaction of rawReactions) {
    if (
      !reaction ||
      typeof reaction.emoji !== 'string' ||
      typeof reaction.userId !== 'string'
    ) {
      continue;
    }
    const current = reactionCounts.get(reaction.emoji) ?? { count: 0, reacted: false };
    current.count += 1;
    current.reacted ||= reaction.userId === currentUserId;
    reactionCounts.set(reaction.emoji, current);
  }

  const reactions: ReactionPill[] = [...reactionCounts].map(([emoji, value]) => ({
    emoji,
    count: value.count,
    reacted: value.reacted,
  }));
  const timestamp = timestampToIso(data.createdAt);
  const isOutgoing = senderId === currentUserId && !isAiCoHost;
  const isPendingWrite = snapshot.metadata.hasPendingWrites;

  return {
    id: snapshot.id,
    conversationId,
    senderId,
    senderName:
      typeof data.senderName === 'string' && data.senderName.trim()
        ? data.senderName
        : senderId === currentUserId
          ? 'You'
          : 'Member',
    senderInitials:
      typeof data.senderInitials === 'string' ? data.senderInitials : undefined,
    isOutgoing,
    text: typeof data.text === 'string' ? data.text : '',
    timestamp,
    edited: data.edited === true,
    read: data.read === true,
    deliveryState: isOutgoing
      ? isPendingWrite
        ? 'sending'
        : data.read === true
          ? 'seen'
          : 'sent'
      : undefined,
    reactions,
    replyTo:
      data.replyTo && typeof data.replyTo === 'object'
        ? (data.replyTo as DirectMessage['replyTo'])
        : undefined,
    isAiCoHost,
    aiPrompt: typeof data.aiPrompt === 'string' ? data.aiPrompt : undefined,
  };
}

export function subscribeToConversations(
  uid: string,
  onData: (conversations: ConversationItem[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const userConversations = query(
    collection(db, 'conversations'),
    where('members', 'array-contains', uid)
  );

  return onSnapshot(
    userConversations,
    (snapshot) => {
      const conversations = [...snapshot.docs]
        .sort((a, b) => {
          const aTime = timestampToIso(a.data({ serverTimestamps: 'estimate' }).updatedAt);
          const bTime = timestampToIso(b.data({ serverTimestamps: 'estimate' }).updatedAt);
          return Date.parse(bTime) - Date.parse(aTime);
        })
        .map((item) => conversationFromSnapshot(item, uid));
      onData(conversations);
    },
    onError
  );
}

export function subscribeToMessages(
  conversationId: string,
  currentUserId: string,
  onData: (messages: DirectMessage[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const messagesQuery = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(
    messagesQuery,
    { includeMetadataChanges: true },
    (snapshot) => {
      onData(snapshot.docs.map((item) => messageFromSnapshot(item, conversationId, currentUserId)));
    },
    onError
  );
}

export function subscribeToQueue(
  conversationId: string,
  onData: (queue: WatchQueueItem[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const queueQuery = query(
    collection(db, 'conversations', conversationId, 'queue'),
    orderBy('position', 'asc')
  );

  return onSnapshot(
    queueQuery,
    (snapshot) => {
      onData(
        snapshot.docs.map((item) => {
          const data = item.data({ serverTimestamps: 'estimate' });
          return {
            id: item.id,
            title: typeof data.title === 'string' ? data.title : '',
            url: typeof data.url === 'string' ? data.url : '',
            addedBy: typeof data.addedBy === 'string' ? data.addedBy : 'Member',
            timestamp: timestampToIso(data.createdAt),
          };
        })
      );
    },
    onError
  );
}

export async function createConversation(
  currentUserId: string,
  input: { name: string; type: ConversationType; memberHandles?: string[] }
): Promise<ConversationItem> {
  if (!currentUserId) throw new Error('Sign in before creating a conversation.');
  let title = input.name.trim();
  if (!title) throw new Error('Enter a conversation name.');

  let members = [currentUserId];
  if (input.type === 'dm') {
    const target = await findUser(title);
    if (!target) {
      throw new Error('No Meridian account matches that name or handle.');
    }
    if (target.uid === currentUserId) {
      throw new Error('You cannot start a direct message with yourself.');
    }
    title = target.displayName?.trim() || title;
    members = [currentUserId, target.uid].sort();

    const existingSnapshot = await getDocs(
      query(collection(db, 'conversations'), where('members', 'array-contains', currentUserId))
    );
    const existing = existingSnapshot.docs.find((item) => {
      const data = item.data();
      return (
        data.type === 'dm' &&
        Array.isArray(data.members) &&
        data.members.length === members.length &&
        members.every((memberId) => data.members.includes(memberId))
      );
    });
    if (existing) return conversationFromSnapshot(existing, currentUserId);
  } else {
    for (const handle of new Set(
      (input.memberHandles ?? []).map((value) => value.trim().replace(/^@+/, '').toLowerCase())
    )) {
      if (!handle) continue;
      const invitedUser = await findUserByHandle(handle);
      if (!invitedUser) throw new Error(`No Meridian account matches @${handle}.`);
      members.push(invitedUser.uid);
    }
    members = [...new Set(members)].sort();
  }

  const conversationRef = doc(collection(db, 'conversations'));
  await setDoc(conversationRef, {
    members,
    type: input.type,
    title,
    lastMessage: '',
    lastMessageSenderId: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    id: conversationRef.id,
    name: title,
    initials: getMonogramInitials(title),
    tone: input.type === 'room' ? 'amber' : 'slate',
    memberListSubtitle: input.type === 'dm' ? 'Direct message' : `${members.length} members`,
    isOnline: false,
    isRoom: input.type === 'room',
    isGroup: input.type === 'group' || input.type === 'community',
    isCommunity: input.type === 'community',
    memberCount: members.length,
    category:
      input.type === 'dm'
        ? ['dms']
        : input.type === 'room'
          ? ['rooms']
          : input.type === 'community'
            ? ['communities']
            : ['groups'],
    isFavorite: false,
    isMuted: false,
    lastMessage: 'No messages yet',
    lastMessageOutgoing: false,
    lastMessageRead: false,
    timeLabel: '',
    unreadCount: 0,
    sharedMediaCount: 0,
  };
}

async function findUser(nameOrHandle: string): Promise<UserProfileDocument | null> {
  const raw = nameOrHandle.trim().replace(/^@+/, '');
  if (!raw) return null;

  const handleMatch = await findUserByHandle(raw.toLowerCase());
  if (handleMatch) return handleMatch;

  const byName = await getDocs(
    query(collection(db, 'users'), where('displayName', '==', raw), limit(1))
  );
  const nameMatch = byName.docs[0];
  return nameMatch
    ? ({ uid: nameMatch.id, ...nameMatch.data() } as UserProfileDocument)
    : null;
}

async function findUserByHandle(handle: string): Promise<UserProfileDocument | null> {
  const byHandle = await getDocs(
    query(collection(db, 'users'), where('handle', '==', handle.toLowerCase()), limit(1))
  );
  const match = byHandle.docs[0];
  return match ? ({ uid: match.id, ...match.data() } as UserProfileDocument) : null;
}

export async function listDirectoryUsers(
  currentUserId: string,
  searchTerm = '',
  maxResults = 20
): Promise<UserProfileDocument[]> {
  if (!currentUserId) return [];
  const snap = await getDocs(query(collection(db, 'users'), limit(50)));
  const q = searchTerm.trim().replace(/^@+/, '').toLowerCase();
  const users: UserProfileDocument[] = [];
  for (const docSnap of snap.docs) {
    if (docSnap.id === currentUserId) continue;
    const data = docSnap.data() as Partial<UserProfileDocument>;
    const displayName = typeof data.displayName === 'string' ? data.displayName.trim() : '';
    const handle = typeof data.handle === 'string' ? data.handle.trim() : '';
    if (!displayName && !handle) continue;
    if (q) {
      const hay = `${displayName} ${handle}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    users.push({
      uid: docSnap.id,
      displayName: displayName || handle || 'Meridian User',
      handle,
      photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
      status: typeof data.status === 'string' ? data.status : '',
    });
    if (users.length >= maxResults) break;
  }
  return users.sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export async function sendConversationMessage(
  conversationId: string,
  message: MessageWrite
): Promise<string> {
  const batch = writeBatch(db);
  const messageRef = doc(collection(db, 'conversations', conversationId, 'messages'));
  const conversationRef = doc(db, 'conversations', conversationId);
  batch.set(messageRef, {
    senderId: message.senderId,
    senderName: message.senderName,
    text: message.text,
    createdAt: serverTimestamp(),
    reactions: [],
    ...(message.replyTo ? { replyTo: message.replyTo } : {}),
    ...(message.isAiCoHost ? { isAiCoHost: true } : {}),
    ...(message.aiPrompt ? { aiPrompt: message.aiPrompt } : {}),
  });
  batch.update(conversationRef, {
    lastMessage: message.text,
    lastMessageSenderId: message.senderId,
    updatedAt: serverTimestamp(),
  });
  await batch.commit();
  return messageRef.id;
}

export async function toggleConversationReaction(
  conversationId: string,
  messageId: string,
  userId: string,
  emoji: string
): Promise<void> {
  const messageRef = doc(db, 'conversations', conversationId, 'messages', messageId);
  await runTransaction(db, async (transaction) => {
    const messageSnapshot = await transaction.get(messageRef);
    if (!messageSnapshot.exists()) throw new Error('This message is no longer available.');
    const rawReactions = messageSnapshot.data().reactions;
    const reactions: { emoji: string; userId: string }[] = Array.isArray(rawReactions)
      ? rawReactions.filter(
          (reaction): reaction is { emoji: string; userId: string } =>
            Boolean(reaction) &&
            typeof reaction.emoji === 'string' &&
            typeof reaction.userId === 'string'
        )
      : [];
    const existingIndex = reactions.findIndex(
      (reaction) => reaction.emoji === emoji && reaction.userId === userId
    );
    if (existingIndex >= 0) reactions.splice(existingIndex, 1);
    else reactions.push({ emoji, userId });
    transaction.update(messageRef, { reactions });
  });
}

export async function addConversationQueueItem(
  conversationId: string,
  item: QueueWrite
): Promise<void> {
  await addDoc(collection(db, 'conversations', conversationId, 'queue'), {
    ...item,
    position: Date.now(),
    createdAt: serverTimestamp(),
  });
}

export async function reorderConversationQueue(
  conversationId: string,
  orderedIds: string[]
): Promise<void> {
  const batch = writeBatch(db);
  orderedIds.forEach((id, position) => {
    batch.update(doc(db, 'conversations', conversationId, 'queue', id), { position });
  });
  await batch.commit();
}

export async function removeConversationQueueItem(
  conversationId: string,
  itemId: string
): Promise<void> {
  await deleteDoc(doc(db, 'conversations', conversationId, 'queue', itemId));
}

export async function loadUserProfile(uid: string): Promise<UserProfileDocument | null> {
  const snapshot = await getDoc(doc(db, 'users', uid));
  if (!snapshot.exists()) return null;
  return { uid, ...snapshot.data() } as UserProfileDocument;
}

export async function saveUserProfile(
  user: User,
  profile: Pick<UserProfileDocument, 'displayName' | 'handle' | 'status'>
): Promise<void> {
  const profileRef = doc(db, 'users', user.uid);
  const existing = await getDoc(profileRef);
  const createdAt = existing.exists() ? existing.data().createdAt ?? serverTimestamp() : serverTimestamp();

  await setDoc(
    profileRef,
    {
      uid: user.uid,
      displayName: profile.displayName.trim(),
      handle: profile.handle.trim().replace(/^@+/, '').toLowerCase(),
      photoURL: user.photoURL ?? null,
      status: profile.status.trim(),
      createdAt,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export async function ensureUserProfile(user: User): Promise<void> {
  const profileRef = doc(db, 'users', user.uid);
  const existing = await getDoc(profileRef);
  const existingProfile = existing.data();

  await setDoc(
    profileRef,
    {
      uid: user.uid,
      displayName:
        typeof existingProfile?.displayName === 'string'
          ? existingProfile.displayName
          : user.displayName ?? '',
      handle: typeof existingProfile?.handle === 'string' ? existingProfile.handle : '',
      photoURL:
        existingProfile && 'photoURL' in existingProfile
          ? typeof existingProfile.photoURL === 'string'
            ? existingProfile.photoURL
            : null
          : user.photoURL ?? null,
      status: typeof existingProfile?.status === 'string' ? existingProfile.status : '',
      createdAt: existingProfile?.createdAt ?? serverTimestamp(),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

export function getFirebaseAuthErrorMessage(error: unknown): string {
  const err = typeof error === 'object' && error !== null ? error : { message: String(error) };
  const code = 'code' in err && typeof err.code === 'string' ? err.code : '';
  const message = 'message' in err && typeof err.message === 'string' ? err.message : '';
  const detailedMessage = `${code || 'error'}: ${message || JSON.stringify(err)}`;

  if (!(error instanceof FirebaseError) && !code) {
    return message || detailedMessage;
  }

  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account already exists for this email. Sign in instead.';
    case 'auth/invalid-credential':
    case 'auth/invalid-email':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'The email or password is incorrect.';
    case 'auth/weak-password':
      return 'Choose a password with at least 6 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a moment and try again.';
    case 'auth/network-request-failed':
      return 'Network error. Check your connection and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in was canceled before completing.';
    case 'auth/unauthorized-domain':
      return 'This domain is not authorized for Google Sign-In in Firebase Console.';
    case 'permission-denied':
      return 'Permission denied. Check your sign-in status and Firestore rules.';
    case 'unavailable':
      return 'Service temporarily unavailable. Check your connection and retry.';
    case 'storage/unauthorized':
      return 'Upload blocked by Firebase Storage rules. Check Storage permissions.';
    case 'storage/canceled':
      return 'Upload was canceled.';
    case 'storage/quota-exceeded':
      return 'Firebase Storage quota exceeded.';
    case 'storage/retry-limit-exceeded':
      return 'Upload timed out. Check your connection and retry.';
    case 'storage/object-not-found':
      return 'Uploaded file could not be found.';
    case 'storage/invalid-argument':
      return 'This file format could not be uploaded.';
    default:
      return detailedMessage;
  }
}
