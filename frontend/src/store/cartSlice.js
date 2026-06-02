import { createSlice } from "@reduxjs/toolkit";

const cartSlice = createSlice({
  name: "cart",
  initialState: { items: {} },
  reducers: {
    setItemQuantity: (state, action) => {
      const { productId, quantity } = action.payload;
      if (quantity <= 0) {
        delete state.items[productId];
        return;
      }
      state.items[productId] = quantity;
    },
    increaseItem: (state, action) => {
      const productId = action.payload;
      state.items[productId] = (state.items[productId] || 0) + 1;
    },
    decreaseItem: (state, action) => {
      const productId = action.payload;
      const current = state.items[productId] || 0;
      if (current <= 1) {
        delete state.items[productId];
        return;
      }
      state.items[productId] = current - 1;
    },
    clearCart: (state) => {
      state.items = {};
    },
  },
});

export const { setItemQuantity, increaseItem, decreaseItem, clearCart } =
  cartSlice.actions;

export default cartSlice.reducer;
