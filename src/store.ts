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

  list(filter: { tag?: string } = {}): Bookmark[] {
    const all = [...this.#items.values()];
    return filter.tag ? all.filter((b) => b.tags.includes(filter.tag!)) : all;
  }

  remove(id: number): boolean {
    return this.#items.delete(id);
  }
}
