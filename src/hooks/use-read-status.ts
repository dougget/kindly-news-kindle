import { create } from 'zustand';
import { persist } from 'zustand/middleware';
interface ReadStatusState {
  readArticleIds: string[];
  markAsRead: (id: string) => void;
}
export const useReadStatusStore = create<ReadStatusState>()(
  persist(
    (set) => ({
      readArticleIds: [],
      markAsRead: (id: string) =>
        set((state) => {
          if (state.readArticleIds.includes(id)) return state;
          return { readArticleIds: [...state.readArticleIds, id] };
        }),
    }),
    {
      name: 'kindly-read-status',
    }
  )
);