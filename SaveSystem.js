export class SaveSystem {
  constructor(storage = window.localStorage) {
    this.storage = storage;
  }

  readJSON(key, fallback) {
    try {
      const value = this.storage.getItem(key);
      if (value === null) return fallback;
      const parsed = JSON.parse(value);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : fallback;
    } catch (error) {
      console.error(`Unable to read saved data "${key}":`, error);
      return fallback;
    }
  }

  readNumber(key, fallback = 0) {
    try {
      const value = Number(this.storage.getItem(key));
      return Number.isFinite(value) ? value : fallback;
    } catch (error) {
      console.error(`Unable to read saved number "${key}":`, error);
      return fallback;
    }
  }

  writeJSON(key, value) {
    try {
      this.storage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error(`Unable to save data "${key}":`, error);
      return false;
    }
  }
}
