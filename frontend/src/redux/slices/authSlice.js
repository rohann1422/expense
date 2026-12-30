import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { authApi, categoryApi } from '../../services/endpoints.js';
import { setAccessToken } from '../../services/api.js';

export const fetchCurrentUser = createAsyncThunk(
  'auth/fetchCurrentUser',
  async (_, { rejectWithValue }) => {
    try {
      const res = await authApi.me();
      return res.data.data;
    } catch (err) {
      return rejectWithValue(err?.response?.data?.message || 'Unauthenticated');
    }
  }
);

export const refreshCategories = createAsyncThunk(
  'auth/refreshCategories',
  async () => {
    const res = await categoryApi.list();
    return res.data.data;
  }
);

const initialState = {
  user: null,
  settings: null,
  categories: [],
  isAuthenticated: false,
  initialized: false,
  loading: false,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthBundle(state, action) {
      const { user, settings, categories, accessToken } = action.payload;
      if (accessToken) setAccessToken(accessToken);
      if (user !== undefined) state.user = user;
      if (settings !== undefined) state.settings = settings;
      if (categories !== undefined) state.categories = categories;
      state.isAuthenticated = Boolean(user || state.user);
      state.initialized = true;
    },
    clearAuth(state) {
      setAccessToken(null);
      state.user = null;
      state.settings = null;
      state.categories = [];
      state.isAuthenticated = false;
      state.initialized = true;
    },
    setSettingsLocal(state, action) {
      state.settings = { ...(state.settings || {}), ...action.payload };
    },
    setCategoriesLocal(state, action) {
      state.categories = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.settings = action.payload.settings;
        state.categories = action.payload.categories || [];
        state.isAuthenticated = true;
        state.initialized = true;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.settings = null;
        state.categories = [];
        state.isAuthenticated = false;
        state.initialized = true;
      })
      .addCase(refreshCategories.fulfilled, (state, action) => {
        state.categories = action.payload;
      });
  },
});

export const { setAuthBundle, clearAuth, setSettingsLocal, setCategoriesLocal } = authSlice.actions;
export default authSlice.reducer;
