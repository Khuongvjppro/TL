import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

// Cấu hình cách hiển thị thông báo khi ứng dụng đang mở (Foreground)
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync() {
  let token;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#721827",
    });
  }

  if (Device.isDevice) {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("Quyền nhận thông báo đẩy bị từ chối!");
      return null;
    }

    try {
      // Lấy token thông báo từ Expo
      const tokenData = await Notifications.getExpoPushTokenAsync();
      token = tokenData.data;
      console.log("Expo Push Token: ", token);
    } catch (error) {
      console.log("Lỗi khi lấy Expo Push Token: ", error);
      return null;
    }
  } else {
    console.log("Thông báo đẩy chỉ hoạt động trên thiết bị thật!");
    return null;
  }

  return token;
}
