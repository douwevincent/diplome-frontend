import { openDB } from 'idb';

const database = openDB('diplome-verifier', 1, {
  upgrade(db) {
    db.createObjectStore('files');
  },
});

export interface StoredFile {
  name: string;
  text: string;
  updatedAt: string;
}

export async function loadStoredFile(key: string): Promise<StoredFile | undefined> {
  return (await database).get('files', key);
}

export async function saveStoredFile(key: string, file: StoredFile): Promise<void> {
  await (await database).put('files', file, key);
}
