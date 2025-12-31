import { create } from 'zustand';
import { persist } from 'zustand/middleware';
interface ReaderState {
  isNightMode: boolean;
  zoomLevel: number;
  toggleNightMode: () => void;
  incrementZoom: () => void;
  decrementZoom: () => void;
}
export const useReaderStore = create<ReaderState>()(
  persist(
    (set) => ({
      isNightMode: false,
      zoomLevel: 1.25,
      toggleNightMode: () => set((state) => ({ isNightMode: !state.isNightMode })),
      incrementZoom: () =>
        set((state) => ({
          zoomLevel: Math.min(state.zoomLevel + 0.15, 2.2),
        })),
      decrementZoom: () =>
        set((state) => ({
          zoomLevel: Math.max(state.zoomLevel - 0.15, 1.0),
        })),
    }),
    {
      name: 'kindly-reader-settings',
    }
  )
);
export const useIsNightMode = () => useReaderStore((s) => s.isNightMode);
export const useZoomLevel = () => useReaderStore((s) => s.zoomLevel);
export const useToggleNightMode = () => useReaderStore((s) => s.toggleNightMode);
export const useIncrementZoom = () => useReaderStore((s) => s.incrementZoom);
export const useDecrementZoom = () => useReaderStore((s) => s.decrementZoom);