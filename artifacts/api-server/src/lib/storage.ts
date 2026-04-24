import fs from "node:fs/promises";
import { statSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

function findWorkspaceRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 10; i += 1) {
    const candidate = path.join(dir, "pnpm-workspace.yaml");
    try {
      const stat = statSync(candidate);
      if (stat.isFile()) return dir;
    } catch {
      // keep walking up
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return process.cwd();
}

const WORKSPACE_ROOT = findWorkspaceRoot();
export const TRACKS_FILE = path.join(WORKSPACE_ROOT, "Database.json");
export const USERS_FILE = path.join(WORKSPACE_ROOT, "DatabaseUser.json");

export interface StoredUser {
  id: string;
  username: string;
  createdAt: string;
}

export interface StoredTrack {
  id: string;
  name: string;
  country: string;
  description: string;
  authorId: string;
  authorName: string;
  likes: number;
  data: unknown;
  createdAt: string;
  updatedAt: string;
}

interface UsersFile {
  users: StoredUser[];
}

interface TracksFile {
  tracks: StoredTrack[];
}

let usersCache: UsersFile | null = null;
let tracksCache: TracksFile | null = null;

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      await fs.writeFile(file, JSON.stringify(fallback, null, 2), "utf-8");
      return fallback;
    }
    throw err;
  }
}

async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf-8");
}

async function loadUsers(): Promise<UsersFile> {
  if (!usersCache) {
    usersCache = await readJson<UsersFile>(USERS_FILE, { users: [] });
  }
  return usersCache;
}

async function loadTracks(): Promise<TracksFile> {
  if (!tracksCache) {
    tracksCache = await readJson<TracksFile>(TRACKS_FILE, { tracks: [] });
  }
  return tracksCache;
}

async function persistUsers(): Promise<void> {
  if (!usersCache) return;
  await writeJson(USERS_FILE, usersCache);
}

async function persistTracks(): Promise<void> {
  if (!tracksCache) return;
  await writeJson(TRACKS_FILE, tracksCache);
}

export async function listUsers(): Promise<StoredUser[]> {
  const file = await loadUsers();
  return file.users;
}

export async function getUserById(id: string): Promise<StoredUser | null> {
  const file = await loadUsers();
  return file.users.find((u) => u.id === id) ?? null;
}

export async function getUserByUsername(
  username: string,
): Promise<StoredUser | null> {
  const file = await loadUsers();
  const lower = username.trim().toLowerCase();
  return (
    file.users.find((u) => u.username.toLowerCase() === lower) ?? null
  );
}

export async function createUser(username: string): Promise<StoredUser> {
  const file = await loadUsers();
  const existing = await getUserByUsername(username);
  if (existing) return existing;
  const user: StoredUser = {
    id: randomUUID(),
    username: username.trim(),
    createdAt: new Date().toISOString(),
  };
  file.users.push(user);
  await persistUsers();
  return user;
}

export async function listTracks(authorId?: string): Promise<StoredTrack[]> {
  const file = await loadTracks();
  const all = [...file.tracks].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  if (authorId) return all.filter((t) => t.authorId === authorId);
  return all;
}

export async function getTrackById(id: string): Promise<StoredTrack | null> {
  const file = await loadTracks();
  return file.tracks.find((t) => t.id === id) ?? null;
}

export async function createTrack(input: {
  name: string;
  country: string;
  description: string;
  authorId: string;
  data: unknown;
}): Promise<StoredTrack> {
  const file = await loadTracks();
  const author = await getUserById(input.authorId);
  const now = new Date().toISOString();
  const track: StoredTrack = {
    id: randomUUID(),
    name: input.name,
    country: input.country,
    description: input.description,
    authorId: input.authorId,
    authorName: author?.username ?? "Unknown",
    likes: 0,
    data: input.data,
    createdAt: now,
    updatedAt: now,
  };
  file.tracks.push(track);
  await persistTracks();
  return track;
}

export async function updateTrack(
  id: string,
  input: {
    name: string;
    country: string;
    description: string;
    data: unknown;
  },
): Promise<StoredTrack | null> {
  const file = await loadTracks();
  const idx = file.tracks.findIndex((t) => t.id === id);
  if (idx === -1) return null;
  const existing = file.tracks[idx];
  if (!existing) return null;
  const updated: StoredTrack = {
    ...existing,
    name: input.name,
    country: input.country,
    description: input.description,
    data: input.data,
    updatedAt: new Date().toISOString(),
  };
  file.tracks[idx] = updated;
  await persistTracks();
  return updated;
}

export async function deleteTrack(id: string): Promise<boolean> {
  const file = await loadTracks();
  const idx = file.tracks.findIndex((t) => t.id === id);
  if (idx === -1) return false;
  file.tracks.splice(idx, 1);
  await persistTracks();
  return true;
}

export async function likeTrack(id: string): Promise<StoredTrack | null> {
  const file = await loadTracks();
  const track = file.tracks.find((t) => t.id === id);
  if (!track) return null;
  track.likes += 1;
  await persistTracks();
  return track;
}

export async function getStats(): Promise<{
  trackCount: number;
  userCount: number;
  totalLikes: number;
  latestTrack: StoredTrack | null;
}> {
  const tracksFile = await loadTracks();
  const usersFile = await loadUsers();
  const sorted = [...tracksFile.tracks].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const totalLikes = tracksFile.tracks.reduce((sum, t) => sum + t.likes, 0);
  return {
    trackCount: tracksFile.tracks.length,
    userCount: usersFile.users.length,
    totalLikes,
    latestTrack: sorted[0] ?? null,
  };
}

export async function countTracksByAuthor(authorId: string): Promise<number> {
  const file = await loadTracks();
  return file.tracks.filter((t) => t.authorId === authorId).length;
}
