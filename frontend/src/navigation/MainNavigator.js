import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { useSelector } from "react-redux";
import { getRoleKey } from "../utils/userDisplay";

import DashboardScreen from "../screens/dashboard/DashboardScreen";
import CustomerScreen from "../screens/customer/CustomerScreen";
import CustomerCartScreen from "../screens/customer/CustomerCartScreen";
import CustomerOrdersScreen from "../screens/customer/CustomerOrdersScreen";
import AIChatScreen from "../screens/customer/AIChatScreen";
import ProductListScreen from "../screens/products/ProductListScreen";
import ProductFormScreen from "../screens/products/ProductFormScreen";
import OrderListScreen from "../screens/orders/OrderListScreen";
import OrderDetailScreen from "../screens/orders/OrderDetailScreen";
import CreateOrderScreen from "../screens/orders/CreateOrderScreen";
import TableManagementScreen from "../screens/tables/TableManagementScreen";
import EmployeeListScreen from "../screens/employees/EmployeeListScreen";
import EmployeeFormScreen from "../screens/employees/EmployeeFormScreen";
import ReportScreen from "../screens/reports/ReportScreen";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function ProductStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="ProductList"
        component={ProductListScreen}
        options={{ title: "Thực đơn" }}
      />
      <Stack.Screen
        name="ProductForm"
        component={ProductFormScreen}
        options={{ title: "Thêm/Sửa Sản Phẩm" }}
      />
    </Stack.Navigator>
  );
}

function OrderStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="OrderList"
        component={OrderListScreen}
        options={{ title: "Đơn Hàng" }}
      />
      <Stack.Screen
        name="OrderDetail"
        component={OrderDetailScreen}
        options={{ title: "Chi Tiết Đơn Hàng" }}
      />
      <Stack.Screen
        name="CreateOrder"
        component={CreateOrderScreen}
        options={{ title: "Tạo Đơn Hàng" }}
      />
    </Stack.Navigator>
  );
}

function TableStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="TableManagement"
        component={TableManagementScreen}
        options={{ title: "Quản lý bàn" }}
      />
    </Stack.Navigator>
  );
}

function EmployeeStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="EmployeeList"
        component={EmployeeListScreen}
        options={{ title: "Nhân viên" }}
      />
      <Stack.Screen
        name="EmployeeForm"
        component={EmployeeFormScreen}
        options={{ title: "Thêm/Sửa Nhân Viên" }}
      />
    </Stack.Navigator>
  );
}

function ReportStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="ReportHome"
        component={ReportScreen}
        options={{ title: "Báo cáo" }}
      />
    </Stack.Navigator>
  );
}

export default function MainNavigator() {
  const user = useSelector((state) => state.auth.user);
  const cartItems = useSelector((state) => state.cart.items);
  const role = getRoleKey(user?.role) || user?.role;
  const isAdmin = role === "ADMIN";
  const isManager = role === "MANAGER";
  const isStaff = role === "STAFF" || role === "CASHIER" || role === "BARISTA";
  const isCustomer = role === "CUSTOMER";
  const cartCount = Object.values(cartItems || {}).reduce(
    (sum, quantity) => sum + (Number(quantity) || 0),
    0,
  );

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          const icons = {
            Dashboard: focused ? "home" : "home-outline",
            CustomerMenu: focused ? "restaurant" : "restaurant-outline",
            CustomerCart: focused ? "cart" : "cart-outline",
            CustomerOrders: focused ? "time" : "time-outline",
            AIChat: focused ? "sparkles" : "sparkles-outline",
            Products: focused ? "cafe" : "cafe-outline",
            Orders: focused ? "receipt" : "receipt-outline",
            Tables: focused ? "grid" : "grid-outline",
            Employees: focused ? "people" : "people-outline",
            Reports: focused ? "bar-chart" : "bar-chart-outline",
          };
          return (
            <Ionicons name={icons[route.name]} size={size} color={color} />
          );
        },
        tabBarActiveTintColor: "#8C1D31",
        tabBarInactiveTintColor: "gray",
        headerShown: false,
      })}
    >
      {isAdmin || isManager ? (
        <>
          <Tab.Screen
            name="Dashboard"
            component={DashboardScreen}
            options={{ title: "Trang chủ" }}
          />
          <Tab.Screen
            name="Tables"
            component={TableStack}
            options={{ title: "Bàn" }}
          />
          <Tab.Screen
            name="Products"
            component={ProductStack}
            options={{ title: "Thực đơn" }}
          />
          <Tab.Screen
            name="Orders"
            component={OrderStack}
            options={{ title: "Đơn hàng" }}
          />
          <Tab.Screen
            name="Employees"
            component={EmployeeStack}
            options={{ title: "Nhân viên" }}
          />
          <Tab.Screen
            name="Reports"
            component={ReportStack}
            options={{ title: "Báo cáo" }}
          />
        </>
      ) : isStaff ? (
        <>
          <Tab.Screen
            name="Tables"
            component={TableStack}
            options={{ title: "Bàn" }}
          />
          <Tab.Screen
            name="Orders"
            component={OrderStack}
            options={{ title: "Đơn hàng" }}
          />
        </>
      ) : isCustomer ? (
        <>
          <Tab.Screen
            name="CustomerMenu"
            component={CustomerScreen}
            options={{ title: "Thực đơn" }}
          />
          <Tab.Screen
            name="CustomerCart"
            component={CustomerCartScreen}
            options={{
              title: "Giỏ hàng",
              tabBarBadge: cartCount > 0 ? cartCount : undefined,
              tabBarBadgeStyle: {
                backgroundColor: "#8C1D31",
                color: "#fff",
                fontSize: 10,
                minWidth: 18,
                height: 18,
              },
            }}
          />
          <Tab.Screen
            name="CustomerOrders"
            component={CustomerOrdersScreen}
            options={{ title: "Đơn của tôi" }}
          />
          <Tab.Screen
            name="AIChat"
            component={AIChatScreen}
            options={{ title: "Trợ lý AI" }}
          />
        </>
      ) : (
        <>
          <Tab.Screen
            name="CustomerMenu"
            component={CustomerScreen}
            options={{ title: "Thực đơn" }}
          />
          <Tab.Screen
            name="CustomerCart"
            component={CustomerCartScreen}
            options={{
              title: "Giỏ hàng",
              tabBarBadge: cartCount > 0 ? cartCount : undefined,
              tabBarBadgeStyle: {
                backgroundColor: "#8C1D31",
                color: "#fff",
                fontSize: 10,
                minWidth: 18,
                height: 18,
              },
            }}
            listeners={({ navigation }) => ({
              tabPress: (e) => {
                e.preventDefault();
                const parentNav = navigation.getParent();
                if (parentNav) {
                  parentNav.navigate("Auth", { screen: "Login" });
                  return;
                }
                navigation.navigate("Auth", { screen: "Login" });
              },
            })}
          />
          <Tab.Screen
            name="AIChat"
            component={AIChatScreen}
            options={{ title: "Trợ lý AI" }}
          />
        </>
      )}
    </Tab.Navigator>
  );
}
