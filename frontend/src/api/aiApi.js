import axiosInstance from "./axiosConfig";

/**
 * Gửi tin nhắn và lịch sử trò chuyện lên Backend để nhận tư vấn từ AI.
 * @param {string} message - Tin nhắn hiện tại của người dùng.
 * @param {Array} history - Lịch sử trò chuyện [{role: "user"|"model", text: "nội dung"}].
 */
export const sendChatMessage = async (message, history = []) => {
  const response = await axiosInstance.post("/ai/chat", { message, history });
  return response.data;
};
