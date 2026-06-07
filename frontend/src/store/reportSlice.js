import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  getDailyReport,
  getMonthlyReport,
  getRangeReport,
  getYearlyReport,
} from "../api/reportApi";

export const fetchDailyReport = createAsyncThunk(
  "reports/fetchDaily",
  async (date, thunkAPI) => {
    try {
      const res = await getDailyReport(date);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const fetchMonthlyReport = createAsyncThunk(
  "reports/fetchMonthly",
  async ({ year, month } = {}, thunkAPI) => {
    try {
      const res = await getMonthlyReport({ year, month });
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const fetchRangeReport = createAsyncThunk(
  "reports/fetchRange",
  async ({ startDate, endDate } = {}, thunkAPI) => {
    try {
      const res = await getRangeReport({ startDate, endDate });
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const fetchYearlyReport = createAsyncThunk(
  "reports/fetchYearly",
  async (year, thunkAPI) => {
    try {
      const res = await getYearlyReport(year);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

const reportSlice = createSlice({
  name: "reports",
  initialState: {
    daily: null,
    monthly: null,
    yearly: null,
    range: null,
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchDailyReport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDailyReport.fulfilled, (state, action) => {
        state.loading = false;
        state.daily = action.payload;
      })
      .addCase(fetchDailyReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchMonthlyReport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMonthlyReport.fulfilled, (state, action) => {
        state.loading = false;
        state.monthly = action.payload;
      })
      .addCase(fetchMonthlyReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchYearlyReport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchYearlyReport.fulfilled, (state, action) => {
        state.loading = false;
        state.yearly = action.payload;
      })
      .addCase(fetchYearlyReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
    builder
      .addCase(fetchRangeReport.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRangeReport.fulfilled, (state, action) => {
        state.loading = false;
        state.range = action.payload;
      })
      .addCase(fetchRangeReport.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default reportSlice.reducer;
