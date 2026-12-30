import { createSlice } from '@reduxjs/toolkit';

const savedTheme =
  typeof window !== 'undefined' ? localStorage.getItem('pw_theme') || 'light' : 'light';

const initialState = {
  theme: savedTheme,
  dateRange: 'this_month',
  customStartDate: '',
  customEndDate: '',
  globalSearch: '',
  sidebarOpen: false,
  unreadNotifications: 0,
  toasts: [],
  refreshKey: 0,
};

let toastId = 1;

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setTheme(state, action) {
      state.theme = action.payload;
      if (typeof window !== 'undefined') {
        localStorage.setItem('pw_theme', action.payload);
      }
    },
    setDateRange(state, action) {
      state.dateRange = action.payload;
    },
    setCustomDates(state, action) {
      state.customStartDate = action.payload.startDate;
      state.customEndDate = action.payload.endDate;
      state.dateRange = 'custom';
    },
    setGlobalSearch(state, action) {
      state.globalSearch = action.payload;
    },
    setSidebarOpen(state, action) {
      state.sidebarOpen = action.payload;
    },
    setUnreadNotifications(state, action) {
      state.unreadNotifications = action.payload;
    },
    triggerRefresh(state) {
      state.refreshKey += 1;
    },
    addToast(state, action) {
      const { message, type = 'success', title } = action.payload;
      state.toasts.push({ id: toastId++, message, type, title });
      if (state.toasts.length > 4) state.toasts.shift();
    },
    removeToast(state, action) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
});

export const {
  setTheme,
  setDateRange,
  setCustomDates,
  setGlobalSearch,
  setSidebarOpen,
  setUnreadNotifications,
  triggerRefresh,
  addToast,
  removeToast,
} = uiSlice.actions;

export default uiSlice.reducer;
