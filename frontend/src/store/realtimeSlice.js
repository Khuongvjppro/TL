import { createSlice } from "@reduxjs/toolkit";

const realtimeSlice = createSlice({
  name: "realtime",
  initialState: {
    notifications: [],
    nextId: 1,
    isConnected: false,
    lastConnectedAt: null,
    lastDisconnectedAt: null,
  },
  reducers: {
    setRealtimeConnected: (state, action) => {
      state.isConnected = Boolean(action.payload);
      const now = Date.now();
      if (state.isConnected) {
        state.lastConnectedAt = now;
      } else {
        state.lastDisconnectedAt = now;
      }
    },
    pushRealtimeNotification: (state, action) => {
      const item = {
        id: state.nextId++,
        createdAt: Date.now(),
        ...action.payload,
      };

      state.notifications.unshift(item);
      if (state.notifications.length > 4) {
        state.notifications = state.notifications.slice(0, 4);
      }
    },
    removeRealtimeNotification: (state, action) => {
      state.notifications = state.notifications.filter(
        (n) => n.id !== action.payload,
      );
    },
    clearRealtimeNotifications: (state) => {
      state.notifications = [];
    },
  },
});

export const {
  setRealtimeConnected,
  pushRealtimeNotification,
  removeRealtimeNotification,
  clearRealtimeNotifications,
} = realtimeSlice.actions;

export default realtimeSlice.reducer;
