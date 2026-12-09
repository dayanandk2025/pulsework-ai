import mongoose from "mongoose";
import WorkspaceUserMapping from "../models/WorkspaceUserMapping.js";

const workspaceHandler = (io) => {
    const workspaceUsers = new Map();

    const addSocket = (workspaceId, socket) => {
        const id = String(workspaceId);
        const sockets = workspaceUsers.get(id) ?? [];
        const entry = { userId: String(socket.user.userId), socketId: socket.id };
        if (!sockets.some((item) => item.socketId === entry.socketId)) sockets.push(entry);
        workspaceUsers.set(id, sockets);
    };

    const removeSocket = (socketId) => {
        for (const [workspaceId, sockets] of workspaceUsers) {
            const remaining = sockets.filter((item) => item.socketId !== socketId);
            if (remaining.length) workspaceUsers.set(workspaceId, remaining);
            else workspaceUsers.delete(workspaceId);
        }
    };

    const joinRoom = async (socket, workspaceId) => {
        if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
            return { ok: false, message: "Invalid workspace ID." };
        }

        const isMember = await WorkspaceUserMapping.exists({
            workspaceId,
            userId: socket.user.userId,
        });
        if (!isMember) return { ok: false, message: "Workspace access denied." };

        const room = String(workspaceId);
        await socket.join(room);
        addSocket(room, socket);
        return { ok: true, workspaceId: room, message: "Workspace joined." };
    };

    const leaveRoom = async (socket, workspaceId) => {
        if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
            return { ok: false, message: "Invalid workspace ID." };
        }

        const room = String(workspaceId);
        await socket.leave(room);
        const sockets = (workspaceUsers.get(room) ?? []).filter((item) => item.socketId !== socket.id);
        if (sockets.length) workspaceUsers.set(room, sockets);
        else workspaceUsers.delete(room);
        return { ok: true, workspaceId: room, message: "Workspace left." };
    };

    const broadcastEvent = (workspaceId, eventType, metadata) => {
        io.to(String(workspaceId)).emit(eventType, metadata);
    };

    return { joinRoom, leaveRoom, broadcastEvent, removeSocket };
};

export default workspaceHandler;
