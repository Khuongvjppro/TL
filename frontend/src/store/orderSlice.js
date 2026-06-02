import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
  getAllOrders,
  getMyOrders,
  createOrder,
  updateStatus,
  addOrderItem,
  updateOrderItem,
  cancelOrderItem,
} from "../api/orderApi";
import { getRoleKey, ROLE_LABEL, getSafeText } from "../utils/userDisplay";

const normalizeCreator = (value) => {
  const roleKey = getRoleKey(value);
  if (roleKey) {
    return ROLE_LABEL[roleKey];
  }

  return getSafeText(value, "Không xác định");
};

const normalizeOrder = (order = {}) => ({
  ...order,
  createdBy: normalizeCreator(order?.createdBy),
  tableName: getSafeText(order?.tableName, null),
});

export const fetchOrders = createAsyncThunk(
  "orders/fetchAll",
  async (_, thunkAPI) => {
    try {
      const res = await getAllOrders();
      return (res.data || []).map(normalizeOrder);
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const placeOrder = createAsyncThunk(
  "orders/create",
  async (data, thunkAPI) => {
    try {
      const res = await createOrder(data);
      return normalizeOrder(res.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const fetchMyOrders = createAsyncThunk(
  "orders/fetchMyOrders",
  async (_, thunkAPI) => {
    try {
      const res = await getMyOrders();
      return (res.data || []).map(normalizeOrder);
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const changeOrderStatus = createAsyncThunk(
  "orders/changeStatus",
  async ({ id, value }, thunkAPI) => {
    try {
      const res = await updateStatus(id, value);
      return normalizeOrder(res.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const appendOrderItem = createAsyncThunk(
  "orders/addItem",
  async ({ orderId, data }, thunkAPI) => {
    try {
      const res = await addOrderItem(orderId, data);
      return normalizeOrder(res.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const modifyOrderItem = createAsyncThunk(
  "orders/updateItem",
  async ({ orderId, itemId, data }, thunkAPI) => {
    try {
      const res = await updateOrderItem(orderId, itemId, data);
      return normalizeOrder(res.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

export const removeOrderItem = createAsyncThunk(
  "orders/cancelItem",
  async ({ orderId, itemId, reason }, thunkAPI) => {
    try {
      const res = await cancelOrderItem(orderId, itemId, { reason });
      return normalizeOrder(res.data);
    } catch (error) {
      return thunkAPI.rejectWithValue(error.message);
    }
  },
);

const upsertOrder = (state, order) => {
  const idx = state.list.findIndex((o) => o.id === order.id);
  if (idx !== -1) state.list[idx] = order;
  const myIdx = state.myList.findIndex((o) => o.id === order.id);
  if (myIdx !== -1) state.myList[myIdx] = order;
};

const orderSlice = createSlice({
  name: "orders",
  initialState: { list: [], myList: [], loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(placeOrder.fulfilled, (state, action) => {
        state.list.unshift(action.payload);
        state.myList.unshift(action.payload);
      })
      .addCase(changeOrderStatus.fulfilled, (state, action) => {
        upsertOrder(state, action.payload);
      })
      .addCase(appendOrderItem.fulfilled, (state, action) => {
        upsertOrder(state, action.payload);
      })
      .addCase(modifyOrderItem.fulfilled, (state, action) => {
        upsertOrder(state, action.payload);
      })
      .addCase(removeOrderItem.fulfilled, (state, action) => {
        upsertOrder(state, action.payload);
      })
      .addCase(fetchMyOrders.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMyOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.myList = action.payload;
      })
      .addCase(fetchMyOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default orderSlice.reducer;
