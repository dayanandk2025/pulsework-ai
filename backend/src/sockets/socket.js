import logger from "../config/logger.js";

const setupSocket = (io, workspaceHandler) => {
    io.on("connection", (socket) => {
        logger.info("A user connected", { socketId: socket.id });

        socket.on("workspace:join", async (workspaceId, acknowledge) => {
            const reply = typeof acknowledge === "function" ? acknowledge : () => {};
            try {
                reply(await workspaceHandler.joinRoom(socket, workspaceId));
            } catch (error) {
                logger.error("Could not join workspace", { error: error.message });
                reply({ ok: false, message: "Unable to join workspace updates." });
            }
        });

        socket.on("workspace:leave", async (workspaceId, acknowledge) => {
            const reply = typeof acknowledge === "function" ? acknowledge : () => {};
            reply(await workspaceHandler.leaveRoom(socket, workspaceId));
        });

        socket.on("disconnect", (reason) => {
            workspaceHandler.removeSocket(socket.id);
            logger.info("A user disconnected", { reason });
        });
    });
};

export default setupSocket;
