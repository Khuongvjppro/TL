import { BASE_URL } from "../api/axiosConfig";

const toWsBase = (httpBase) => {
  const ws = httpBase.replace(/^http/, "ws");
  return ws.endsWith("/api") ? ws.slice(0, -4) : ws;
};

const WS_URL = `${toWsBase(BASE_URL)}/ws/events`;

let socket = null;

export const connectRealtime = ({ onMessage, onOpen, onClose }) => {
  if (socket) {
    try {
      socket.close();
    } catch (e) {
      // no-op
    }
  }

  socket = new WebSocket(WS_URL);

  socket.onopen = () => {
    if (onOpen) onOpen();
  };

  socket.onmessage = (event) => {
    if (!onMessage) return;
    try {
      const parsed = JSON.parse(event.data);
      onMessage(parsed);
    } catch (e) {
      onMessage({ type: "RAW_MESSAGE", payload: event.data });
    }
  };

  socket.onclose = () => {
    if (onClose) onClose();
  };

  socket.onerror = () => {
    if (onClose) onClose();
  };

  return socket;
};

export const disconnectRealtime = () => {
  if (!socket) return;
  try {
    socket.close();
  } catch (e) {
    // no-op
  } finally {
    socket = null;
  }
};
