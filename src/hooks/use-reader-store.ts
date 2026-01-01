import { create } from 'zustand';
import { persist } from 'zustand/middleware';
interface ReaderState {
  isNightMode: boolean;
  zoomLevel: number;
  isFlashing: boolean;
  lastRefresh: number;
  toggleNightMode: () => void;
  incrementZoom: () => void;
  decrementZoom: () => void;
  triggerFlash: () => void;
}
export const useReaderStore = create<ReaderState>()(
  persist(
    (set, get) => ({
      isNightMode: false,
      zoomLevel: 1.25,
      isFlashing: false,
      lastRefresh: Date.now(),
      toggleNightMode: () => set((state) => ({ isNightMode: !state.isNightMode })),
      incrementZoom: () =>
        set((state) => ({
          zoomLevel: Math.min(state.zoomLevel + 0.15, 2.2),
        })),
      decrementZoom: () =>
        set((state) => ({
          zoomLevel: Math.max(state.zoomLevel - 0.15, 1.0),
        })),
      triggerFlash: () => {
        if (get().isFlashing) return;
        set({ isFlashing: true });
        setTimeout(() => {
          set({ isFlashing: false, lastRefresh: Date.now() });
        }, 80); // Optimal timing for E-Ink refresh flash
      },
    }),
    {
      name: 'kindly-reader-settings-v2',
      partialize: (state) => ({
        isNightMode: state.isNightMode,
        zoomLevel: state.zoomLevel,
      }),
    }
  )
);
export const useIsNightMode = () => useReaderStore((s) => s.isNightMode);
export const useZoomLevel = () => useReaderStore((s) => s.zoomLevel);
export const useIsFlashing = () => useReaderStore((s) => s.isFlashing);
export const useToggleNightMode = () => useReaderStore((s) => s.toggleNightMode);
export const useIncrementZoom = () => useReaderStore((s) => s.incrementZoom);
export const useDecrementZoom = () => useReaderStore((s) => s.decrementZoom);
export const useTriggerFlash = () => useReaderStore((s) => s.triggerFlash);