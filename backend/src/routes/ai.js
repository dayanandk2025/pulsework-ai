import { Router } from "express";
import { analyzeContent } from "../../ai/gemini-test.js";
import Task from "../models/Task.js";
import WorkspaceUserMapping from "../models/WorkspaceUserMapping.js";
import logger from "../config/logger.js";

//text box
//sent button
//text window
//ai summarization without file attachment  
//default prompt shold be there 
const router = Router();

const DEFAULT_PROMPT =
  "Summarize this task clearly. Include the objective, important details, and a short list of actionable next steps. Keep the response concise and easy to scan.";

router.post("/analyse/:id", async (req, res) => {
  const userId = req.user.userId;
  const taskId = req.params.id;
  let task;
  try {
    task = await Task.findById(taskId);
  } catch {
    return res.status(404).json({ message: "Task not found" });
  }

  if (!task) {
    return res.status(404).json({ message: "Task not found" });
  }

  const isOwner = String(task.userId) === String(userId);
  if (!isOwner) {
    if (!task.workspaceId) {
      return res.status(403).json({ message: "You do not have permission to analyse this task." });
    }

    const membership = await WorkspaceUserMapping.exists({
      workspaceId: task.workspaceId,
      userId,
    });
    if (!membership) {
      return res.status(403).json({ message: "You do not have permission to analyse this task." });
    }
  }

  try {
    const description = task.description?.trim() || "No description was provided.";
    const requestedPrompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    const prompt = `${requestedPrompt || DEFAULT_PROMPT}\n\nTask title: ${task.title}\nTask status: ${task.status}\nOwner: ${task.owner}\nDescription: ${description}`;
    const result = await analyzeContent(prompt);
    return res.json({ message: "Analysis completed", taskId, result });
  } catch (error) {
    logger.error("AI analysis failed", { error: error.message });
    return res.status(500).json({ message: "Unable to analyse the contents." });
  }
});

export default router;


