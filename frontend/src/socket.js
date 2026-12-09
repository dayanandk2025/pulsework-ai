import { io } from "socket.io-client";

const socket = io("http://localhost:3000", { autoConnect: false });

export const setSocketToken = (token) => {
  socket.auth = { token };
};

export default socket;
