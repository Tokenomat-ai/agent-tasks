export interface Bookmark {
  id: number;
  url: string;
  title: string;
  tags: string[];
  createdAt: string;
}

export type NewBookmark = Pick<Bookmark, "url" | "title" | "tags">;

export class BookmarkStore {
  #items = new Map<number, Bookmark>();
  #nextId = 1;

  add(input: NewBookmark): Bookmark {
    const bookmark: Bookmark = {
      id: this.#nextId++,
      url: input.url,
      title: input.title,
      tags: input.tags,
      createdAt: new Date().toISOString(),
    };
    this.#items.set(bookmark.id, bookmark);
    return bookmark;
  }

  get(id: number): Bookmark | undefined {
    return this.#items.get(id);
  }

  update(id: number, patch: Partial<NewBookmark>): Bookmark | undefined {
    const bookmark = this.#items.get(id);
    if (!bookmark) return undefined;
    const updated: Bookmark = {
      id: bookmark.id,
      url: patch.url ?? bookmark.url,
      title: patch.title ?? bookmark.title,
      tags: patch.tags ?? bookmark.tags,
      createdAt: bookmark.createdAt,
    };
    this.#items.set(id, updated);
    return updated;
  }

  list(filter: { tag?: string } = {}): Bookmark[] {
    const all = [...this.#items.values()];
    return filter.tag ? all.filter((b) => b.tags.includes(filter.tag!)) : all;
  }

  remove(id: number): boolean {
    return this.#items.delete(id);
  }
}
