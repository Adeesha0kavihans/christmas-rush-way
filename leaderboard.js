import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp
} from 'firebase/firestore';

const SCORES = 'leaderboard';

export function createLeaderboardService(db) {
  return {
    async getTopScores(maxResults = 10) {
      const count = Math.max(1, Math.min(100, Math.floor(maxResults)));
      const result = await getDocs(
        query(collection(db, SCORES), orderBy('score', 'desc'), limit(count))
      );
      return result.docs.map((entry) => ({ id: entry.id, ...entry.data() }));
    },
    async submitScore({ uid, displayName, score }) {
      if (!uid || !Number.isSafeInteger(score) || score < 0) {
        throw new TypeError('A user ID and non-negative integer score are required.');
      }
      return addDoc(collection(db, SCORES), {
        uid,
        displayName: typeof displayName === 'string' ? displayName.slice(0, 60) : '',
        score,
        createdAt: serverTimestamp()
      });
    }
  };
}
