import { io } from "socket.io-client";
import { socketUrl } from "./config";

const socket = io(socketUrl, { autoConnect: false });

export const setSocketToken = (token) => {
  socket.auth = { token };
};

export default socket;
