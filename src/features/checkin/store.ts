import { create } from 'zustand'
import type { CheckinKind } from '../../core/checkin/checkin'

interface CheckinSheetState {
  kind: CheckinKind | null
  open: boolean
  /** Increments per opening, so the flow re-reads where it was left */
  seq: number
  show: (kind: CheckinKind) => void
  close: () => void
}

/** The check-in sheet (transient UI state → Zustand); opened from Today's card, a reminder or Hızlı Ekle. */
export const useCheckinSheet = create<CheckinSheetState>((set) => ({
  kind: null,
  open: false,
  seq: 0,
  show: (kind) => set((s) => ({ kind, open: true, seq: s.seq + 1 })),
  close: () => set({ open: false }),
}))

export const openCheckin = (kind: CheckinKind) => useCheckinSheet.getState().show(kind)
