import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getAllTables,
  updateTableStatus as updateStatusApi,
} from "../api/tableApi";

export const fetchTables = createAsyncThunk(
  "tables/fetchAll",
  async (_, thunkAPI) => {
    try {
      const res = await getAllTables();
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const changeTableStatus = createAsyncThunk(
  "tables/changeStatus",
  async ({ id, status }, thunkAPI) => {
    try {
      const res = await updateStatusApi(id, status);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

const tableSlice = createSlice({
  name: "tables",
  initialState: { list: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchTables.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchTables.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchTables.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(changeTableStatus.fulfilled, (state, action) => {
        const idx = state.list.findIndex((t) => t.id === action.payload.id);
        if (idx !== -1) state.list[idx] = action.payload;
      });
  },
});

export default tableSlice.reducer;
