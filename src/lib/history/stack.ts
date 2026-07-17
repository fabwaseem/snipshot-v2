import type { EditorSnapshot, HistoryPushOptions } from "./types";
import { cloneSnapshot } from "./snapshot";

const DEFAULT_LIMIT = 80;
const COALESCE_MS = 450;

/**
 * Bounded undo/redo stack for editor document snapshots.
 * Supports coalescing rapid edits (slider drags) under a shared key.
 */
export class HistoryStack {
  private past: EditorSnapshot[] = [];
  private future: EditorSnapshot[] = [];
  private coalesceKey: string | null = null;
  private coalesceAt = 0;
  private readonly limit: number;

  constructor(limit = DEFAULT_LIMIT) {
    this.limit = limit;
  }

  get canUndo() {
    return this.past.length > 0;
  }

  get canRedo() {
    return this.future.length > 0;
  }

  get undoCount() {
    return this.past.length;
  }

  get redoCount() {
    return this.future.length;
  }

  /**
   * Record the document state *before* a mutation.
   * Call this immediately prior to applying the change.
   */
  push(before: EditorSnapshot, opts: HistoryPushOptions = {}) {
    const snap = cloneSnapshot(before);
    const key = opts.coalesceKey ?? null;
    const now = Date.now();

    if (
      key &&
      key === this.coalesceKey &&
      now - this.coalesceAt < COALESCE_MS &&
      this.past.length > 0
    ) {
      // Keep the original "before" from the start of this drag/session.
      this.coalesceAt = now;
      this.future = [];
      return;
    }

    this.past.push(snap);
    if (this.past.length > this.limit) {
      this.past.shift();
    }
    this.future = [];
    this.coalesceKey = key;
    this.coalesceAt = now;
  }

  /** Force the next push to start a fresh history entry. */
  breakCoalesce() {
    this.coalesceKey = null;
    this.coalesceAt = 0;
  }

  /**
   * Undo: push `current` onto future, return the previous snapshot.
   * Returns null if there is nothing to undo.
   */
  undo(current: EditorSnapshot): EditorSnapshot | null {
    if (!this.past.length) return null;
    const prev = this.past.pop()!;
    this.future.unshift(cloneSnapshot(current));
    if (this.future.length > this.limit) {
      this.future.pop();
    }
    this.breakCoalesce();
    return prev;
  }

  /**
   * Redo: push `current` onto past, return the next snapshot.
   * Returns null if there is nothing to redo.
   */
  redo(current: EditorSnapshot): EditorSnapshot | null {
    if (!this.future.length) return null;
    const next = this.future.shift()!;
    this.past.push(cloneSnapshot(current));
    if (this.past.length > this.limit) {
      this.past.shift();
    }
    this.breakCoalesce();
    return next;
  }

  clear() {
    this.past = [];
    this.future = [];
    this.breakCoalesce();
  }
}
