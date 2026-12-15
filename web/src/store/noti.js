import { create } from 'zustand';

export const useNoti = create((set) => ({
  message: '',
  messageType: '',

  filterValues: { text: '', device: '', parse: '', type: '', card: '', app: '', account: '' },
  setFilterValue: (id, value) => set((s) => ({ filterValues: { ...s.filterValues, [id]: value } })),

  busy: false,
  setBusy: (busy) => set({ busy }),

  armDelete: '',
  setArmDelete: (armDelete) => set({ armDelete }),

  notifications: [],
  setNotifications: (notifications) => set({ notifications }),

  setMessage: (text, type = '') => set({ message: text, messageType: type }),
}));
