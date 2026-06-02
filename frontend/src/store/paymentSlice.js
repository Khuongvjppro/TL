import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import {
  createPayment,
  createVnpayPayment,
  getAllPayments,
  getPaymentByOrder,
} from "../api/paymentApi";

export const createOrderPayment = createAsyncThunk(
  "payments/create",
  async (payload, thunkAPI) => {
    try {
      const res = await createPayment(payload);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const createVnpayOrderPayment = createAsyncThunk(
  "payments/createVnpay",
  async (orderId, thunkAPI) => {
    try {
      const res = await createVnpayPayment(orderId);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const fetchPaymentByOrder = createAsyncThunk(
  "payments/fetchByOrder",
  async (orderId, thunkAPI) => {
    try {
      const res = await getPaymentByOrder(orderId);
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const fetchPayments = createAsyncThunk(
  "payments/fetchAll",
  async (_, thunkAPI) => {
    try {
      const res = await getAllPayments();
      return res.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

const paymentSlice = createSlice({
  name: "payments",
  initialState: {
    list: [],
    byOrderId: {},
    loading: false,
    error: null,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(createOrderPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createOrderPayment.fulfilled, (state, action) => {
        state.loading = false;
        state.byOrderId[action.payload.orderId] = action.payload;
      })
      .addCase(createOrderPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createVnpayOrderPayment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createVnpayOrderPayment.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createVnpayOrderPayment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchPaymentByOrder.fulfilled, (state, action) => {
        state.byOrderId[action.payload.orderId] = action.payload;
      })
      .addCase(fetchPayments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPayments.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchPayments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default paymentSlice.reducer;
