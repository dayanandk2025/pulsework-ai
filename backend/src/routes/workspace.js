
import express from "express";
import Workspace from "../models/Workspace.js";
import WorkspaceUserMapping from "../models/WorkspaceUserMapping.js";
import User from "../models/User.js";
import Task from "../models/Task.js";
import mongoose from "mongoose";

const router = express.Router();

const getMembership = (workspaceId, userId) =>
    WorkspaceUserMapping.findOne({ workspaceId, userId });

const getWorkspaceHandler = (req) => req.app.get("workspaceHandler");

// List workspaces available to the signed-in user, including members and shared tasks.
router.get("/", async (req, res) => {
    try {
        const memberships = await WorkspaceUserMapping.find({ userId: req.user.userId });
        const workspaceIds = memberships.map((item) => item.workspaceId);
        const workspaces = await Workspace.find({ _id: { $in: workspaceIds } }).lean();
        const members = await WorkspaceUserMapping.find({ workspaceId: { $in: workspaceIds } })
            .populate("userId", "name email")
            .lean();
        const tasks = await Task.find({ workspaceId: { $in: workspaceIds } }).lean();

        res.json(workspaces.map((workspace) => ({
            ...workspace,
            members: members
                .filter((member) => String(member.workspaceId) === String(workspace._id))
                .map((member) => ({
                    id: member.userId?._id,
                    name: member.userId?.name,
                    email: member.userId?.email,
                    role: member.role,
                })),
            tasks: tasks.filter((task) => String(task.workspaceId) === String(workspace._id)),
        })));
    } catch (error) {
        res.status(500).json({ message: "Unable to load workspaces." });
    }
});

// Create Workspace
router.post("/", async (req, res) => {
    let workspace;
    try {
        const { name } = req.body;
        const userId = req.user.userId;

        workspace = await Workspace.create({
            name,
            userId
        });
        await WorkspaceUserMapping.create({
            workspaceId: workspace._id,
            userId,
            role: "owner"
        });
        res.status(201).json({
            message: "Workspace created successfully",
            workspace
        });
    } catch (error) {
        if (workspace?._id) await Workspace.deleteOne({ _id: workspace._id });
        res.status(500).json({
            message: "Error creating workspace",
            error: error.message
       });
    }
});

router.post("/:workspaceId/tasks", async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.workspaceId)) {
            return res.status(400).json({ message: "Invalid workspace ID" });
        }
        const membership = await getMembership(req.params.workspaceId, req.user.userId);
        if (!membership) return res.status(403).json({ message: "You are not a member of this workspace" });

        const { title, description = "", status = "To do", owner = req.user.userId } = req.body;
        const task = await Task.create({
            title,
            description,
            status,
            owner,
            userId: req.user.userId,
            workspaceId: req.params.workspaceId,
        });
        const populated = await Task.findById(task._id).populate("workspaceId", "name");
        const eventTask = populated.toObject();
        eventTask.workspaceId = req.params.workspaceId;
        getWorkspaceHandler(req)?.broadcastEvent(
            req.params.workspaceId,
            "workspace:task-created",
            eventTask
        );
        res.status(201).json(populated);
    } catch (error) {
        res.status(400).json({ message: error.message });
    }
});

// Add an existing user to a workspace by email (workspace admin only)
router.post("/:workspaceId/users", async (req, res) => {
    try {
        const { email, userId: requestedUserId } = req.body;
        const userId = req.user.userId;

        if (!mongoose.Types.ObjectId.isValid(req.params.workspaceId)) {
            return res.status(400).json({ message: "Invalid workspace ID" });
        }

        if ((!email || !email.trim()) && !requestedUserId) {
            return res.status(400).json({ message: "User email or user ID is required" });
        }
        if (requestedUserId && !mongoose.Types.ObjectId.isValid(requestedUserId)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const requesterMembership = await getMembership(req.params.workspaceId, userId);
        if (!requesterMembership || !["owner", "admin"].includes(requesterMembership.role)) {
            return res.status(403).json({ message: "Only the workspace owner or admin can add users" });
        }

        const workspace = await Workspace.findById(req.params.workspaceId);
        if (!workspace) {
            return res.status(404).json({ message: "Workspace not found" });
        }

        const user = await User.findOne(requestedUserId
            ? { _id: requestedUserId }
            : { email: email.trim().toLowerCase() });

        if (!user) {
            return res.status(404).json({ message: "No user found with the provided identity" });
        }

        const existingMembership = await getMembership(workspace._id, user._id);
        if (existingMembership) {
            return res.status(409).json({ message: "User is already in this workspace" });
        }

        const workspaceUser = await WorkspaceUserMapping.create({
            workspaceId: workspace._id,
            userId: user._id,
            role: "member"
        });

        getWorkspaceHandler(req)?.broadcastEvent(req.params.workspaceId, "workspace:member-added", {
            workspaceId: String(req.params.workspaceId),
            user: { id: user._id, name: user.name, email: user.email, role: workspaceUser.role },
        });

        return res.status(201).json({
            message: "User added to workspace successfully",
            workspaceUser,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: workspaceUser.role
            }
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ message: "User is already in this workspace" });
        }

        return res.status(500).json({
            message: "Unable to add user to workspace",
            error: error.message
        });
    }
});

export default router;
