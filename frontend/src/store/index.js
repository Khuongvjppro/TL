import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import productReducer from "./productSlice";
import orderReducer from "./orderSlice";
import tableReducer from "./tableSlice";
import cartReducer from "./cartSlice";
import paymentReducer from "./paymentSlice";
import employeeReducer from "./employeeSlice";
import reportReducer from "./reportSlice";
import realtimeReducer from "./realtimeSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    products: productReducer,
    orders: orderReducer,
    tables: tableReducer,
    cart: cartReducer,
    payments: paymentReducer,
    employees: employeeReducer,
    reports: reportReducer,
    realtime: realtimeReducer,
  },
});
