export type MusicTrack = {
  id: string;
  owner: string;
  title: string;
  artist: string;
  blob: Blob;
  addedAt: number;
};

export type MusicCollection = {
  id: string;
  owner: string;
  type: "playlist" | "album";
  name: string;
  trackIds: string[];
  createdAt: number;
};

const DB_NAME = "toi-tu-lap-music";
const STORE_NAME = "tracks";
const COLLECTIONS_STORE = "collections";

function storedTrack(value: unknown, owner: string): MusicTrack | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<MusicTrack>;
  if (typeof row.id !== "string" || !row.id || row.owner !== owner || !(row.blob instanceof Blob) || row.blob.size <= 0) return null;
  return {id:row.id,owner,blob:row.blob,
    title:typeof row.title === "string" && row.title.trim() ? row.title.slice(0,120) : "Bài hát chưa đặt tên",
    artist:typeof row.artist === "string" && row.artist.trim() ? row.artist.slice(0,90) : "Nhạc trên thiết bị",
    addedAt:typeof row.addedAt === "number" && Number.isFinite(row.addedAt) ? row.addedAt : 0};
}

function storedCollection(value: unknown, owner: string): MusicCollection | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<MusicCollection>;
  if (typeof row.id !== "string" || !row.id || row.owner !== owner || !["playlist","album"].includes(row.type || "")) return null;
  return {id:row.id,owner,type:row.type!,name:typeof row.name === "string" && row.name.trim() ? row.name.slice(0,60) : "Bộ sưu tập nhạc",
    trackIds:Array.isArray(row.trackIds) ? [...new Set(row.trackIds.filter((id):id is string=>typeof id === "string" && !!id))] : [],
    createdAt:typeof row.createdAt === "number" && Number.isFinite(row.createdAt) ? row.createdAt : 0};
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" }).createIndex("owner", "owner", { unique: false });
      }
      if (!database.objectStoreNames.contains(COLLECTIONS_STORE)) {
        database.createObjectStore(COLLECTIONS_STORE, { keyPath: "id" }).createIndex("owner", "owner", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error("Thư viện nhạc đang được mở ở một phiên khác."));
  });
}

export async function listMusic(owner: string): Promise<MusicTrack[]> {
  const database = await openDatabase();
  try {
    return await new Promise<MusicTrack[]>((resolve, reject) => {
      const request = database.transaction(STORE_NAME, "readonly").objectStore(STORE_NAME).index("owner").getAll(owner);
      // Read old/incomplete rows defensively without deleting the original data.
      request.onsuccess = () => resolve((request.result as unknown[]).map(value=>storedTrack(value,owner)).filter((track):track is MusicTrack=>track!==null).sort((a,b)=>a.addedAt-b.addedAt));
      request.onerror = () => reject(request.error);
    });
  } finally { database.close(); }
}

export async function saveMusic(tracks: MusicTrack[]): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      for (const track of tracks) transaction.objectStore(STORE_NAME).put(track);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { database.close(); }
}

export async function deleteMusic(id: string): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction([STORE_NAME, COLLECTIONS_STORE], "readwrite");
      transaction.objectStore(STORE_NAME).delete(id);
      const request = transaction.objectStore(COLLECTIONS_STORE).getAll();
      request.onsuccess = () => {
        for (const collection of request.result as MusicCollection[]) {
          if (Array.isArray(collection?.trackIds) && collection.trackIds.includes(id)) transaction.objectStore(COLLECTIONS_STORE).put({ ...collection, trackIds: collection.trackIds.filter((item) => item !== id) });
        }
      };
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { database.close(); }
}

export async function listCollections(owner: string): Promise<MusicCollection[]> {
  const database = await openDatabase();
  try {
    return await new Promise<MusicCollection[]>((resolve, reject) => {
      const request = database.transaction(COLLECTIONS_STORE, "readonly").objectStore(COLLECTIONS_STORE).index("owner").getAll(owner);
      request.onsuccess = () => resolve((request.result as unknown[]).map(value=>storedCollection(value,owner)).filter((collection):collection is MusicCollection=>collection!==null).sort((a,b)=>a.createdAt-b.createdAt));
      request.onerror = () => reject(request.error);
    });
  } finally { database.close(); }
}

export async function saveCollections(collections: MusicCollection[]): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(COLLECTIONS_STORE, "readwrite");
      for (const collection of collections) transaction.objectStore(COLLECTIONS_STORE).put(collection);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { database.close(); }
}

export async function deleteCollection(id: string): Promise<void> {
  const database = await openDatabase();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(COLLECTIONS_STORE, "readwrite");
      transaction.objectStore(COLLECTIONS_STORE).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally { database.close(); }
}

export function musicDetails(filename: string): { title: string; artist: string } {
  const base = filename.replace(/\.(mp3|m4a|aac|wav|ogg|oga|flac|webm|opus)$/i, "").replace(/[_]+/g, " ").trim();
  const divider = base.indexOf(" - ");
  return divider > 0
    ? { artist: base.slice(0, divider).trim().slice(0, 90), title: base.slice(divider + 3).trim().slice(0, 120) }
    : { artist: "Nhạc trên thiết bị", title: (base || "Bài hát chưa đặt tên").slice(0, 120) };
}
