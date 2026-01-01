import { create } from 'zustand';
import { persist, PersistOptions } from 'zustand/middleware';
interface ReadStatusState {
  readArticleIds: string[];
  markAsRead: (id: string) => void;
}
type ReadStatusPersist = (
  config: (
    set: (
      partial: ReadStatusState | Partial<ReadStatusState> | ((state: ReadStatusState) => ReadStatusState | Partial<ReadStatusState>),
      replace?: boolean
    ) => void,
    get: () => ReadStatusState,
    api: any
  ) => ReadStatusState,
  options: PersistOptions<ReadStatusState, Partial<ReadStatusState>>
) => (
  set: (
    partial: ReadStatusState | Partial<ReadStatusState> | ((state: ReadStatusState) => ReadStatusState | Partial<ReadStatusState>),
    replace?: boolean
  ) => void,
  get: () => ReadStatusState,
  api: any
) => ReadStatusState;
export const useReadStatusStore = create<ReadStatusState>()(
  (persist as ReadStatusPersist)(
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
      partialize: (state) => ({ readArticleIds: state.readArticleIds }),
    }
  )
);
export const useReadArticleIds = () => useReadStatusStore((s) => s.readArticleIds);
export const useMarkAsRead = () => useReadStatusStore((s) => s.markAsRead);