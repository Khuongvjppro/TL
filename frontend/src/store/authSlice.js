import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { login as loginApi, updateProfile as updateProfileApi } from "../api/authApi";
import { sanitizeUser } from "../utils/userDisplay";

// Async action: Đăng nhập
export const loginUser = createAsyncThunk(
  "auth/login",
  async ({ username, password }, thunkAPI) => {
    try {
      const res = await loginApi(username, password);
      const data = sanitizeUser(res.data);
      await AsyncStorage.setItem("token", data.token);
      await AsyncStorage.setItem("user", JSON.stringify(data));
      return data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

// Async action: Lấy user từ storage khi mở app
export const loadUser = createAsyncThunk("auth/loadUser", async () => {
  const token = await AsyncStorage.getItem("token");
  const rawUser = await AsyncStorage.getItem("user");
  if (!token || !rawUser) {
    return null;
  }
  try {
    const parsed = JSON.parse(rawUser);
    return sanitizeUser({ ...parsed, token });
  } catch (e) {
    return null;
  }
});

export const logoutUser = createAsyncThunk("auth/logout", async () => {
  await AsyncStorage.removeItem("token");
  await AsyncStorage.removeItem("user");
  return null;
});

// Async action: Cập nhật thông tin cá nhân
export const updateUserProfile = createAsyncThunk(
  "auth/updateUserProfile",
  async (profileData, thunkAPI) => {
    try {
      const res = await updateProfileApi(profileData);
      const data = sanitizeUser(res.data);
      
      const rawUser = await AsyncStorage.getItem("user");
      let currentUser = {};
      if (rawUser) {
        currentUser = JSON.parse(rawUser);
      }
      
      const updatedUser = { ...currentUser, ...data };
      await AsyncStorage.setItem("user", JSON.stringify(updatedUser));
      return updatedUser;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    token: null,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.token = action.payload.token;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(loadUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.token = action.payload?.token || null;
      })
      .addCase(loadUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadUser.rejected, (state) => {
        state.loading = false;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.error = null;
      })
      .addCase(updateUserProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUserProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.error = null;
      })
      .addCase(updateUserProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default authSlice.reducer;
