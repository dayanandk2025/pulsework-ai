
import mongoose from "mongoose";
const workspaceUserMappingSchema = new mongoose.Schema({
    workspaceId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Workspace",
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    role: {
        type: String,
        enum: [ "owner", "admin", "member"],
        default: "member"
    }
});
// Prevent the same user from joining the same workspace twice
workspaceUserMappingSchema.index(
    { workspaceId: 1, userId: 1 },
    { unique: true }
);
workspaceUserMappingSchema.index({ userId: 1, workspaceId: 1 });
const WorkspaceUserMapping = mongoose.model(
    "WorkspaceUserMapping",
    workspaceUserMappingSchema,
    "workspaceusermappings"
);
export default WorkspaceUserMapping;
