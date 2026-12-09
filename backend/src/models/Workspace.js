
import mongoose from "mongoose";
const workspaceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },

    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
});
const Workspace = mongoose.model("Workspace", workspaceSchema, "workspaces");
export default Workspace;
