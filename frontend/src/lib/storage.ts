/**
 * Reading a saved preference must never take the page down. When a browser
 * blocks storage, even mentioning `localStorage` throws, `typeof` included.
 */
export function readPreference(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Remembering is a convenience; a browser that refuses still gets the change. */
export function writePreference(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Nothing to do: the choice lasts until the page is closed.
  }
}
