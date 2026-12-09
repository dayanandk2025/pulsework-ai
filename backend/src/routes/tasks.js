import { Router } from "express"
import multer from "multer"
import Task from "../models/Task.js"
import WorkspaceUserMapping from "../models/WorkspaceUserMapping.js"
import cloudinary from "../config/cloudinary.js"
const router = Router()

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    callback(null, file.mimetype.startsWith("image/"));
  },
});

const uploadToCloudinary = (file) =>
  cloudinary.uploader.upload(
    `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
    { folder: "pulseworks/tasks", resource_type: "auto" }
  );
// let tasks=[
//     {
//     id:1,
//     title:"Study js",
//     description:"",
//     status:"todo",
//     owner:"Alex"
//     },{
//         id:2,
//         title:"Create Frontend Modules",
//         description:"",
//         status:"todo",
//         owner:"Alex"
//     }
// ]

// let nextId=3
router.get('/', async (req, res) => {
  try {
    const memberships = await WorkspaceUserMapping.find({ userId: req.user.userId }).select("workspaceId");
    const workspaceIds = memberships.map(({ workspaceId }) => workspaceId);
    const tasks = await Task.find({ $or: [{ userId: req.user.userId }, { workspaceId: { $in: workspaceIds } }] }).lean();
    res.json(tasks.map((task) => ({
      ...task,
      canEdit: String(task.userId) === String(req.user.userId),
    })));
  } catch (error) {
    res.status(500).json({ message: "Unable to load tasks." });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const memberships = await WorkspaceUserMapping.find({ userId: req.user.userId }).select("workspaceId");
    const task = await Task.findOne({
      _id: req.params.id, $or: [
        { userId: req.user.userId },
        { workspaceId: { $in: memberships.map(({ workspaceId }) => workspaceId) } },
      ]
    });

    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ ...task.toObject(), canEdit: String(task.userId) === String(req.user.userId) });
  } catch (error) {
    res.status(404).json({ message: "Task not found" });
  }
});

router.post("/:id/attachments", upload.array("attachments", 5), async (req, res) => {
  if (!req.files?.length) {
    return res.status(400).json({ message: "Choose an image to upload." });
  }

  try {
    const task = await Task.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const uploadedAttachments = await Promise.all(
      req.files.map(async (file) => {
        const uploaded = await uploadToCloudinary(file);
        return {
          name: file.originalname,
          url: uploaded.secure_url,
          publicId: uploaded.public_id,
          resourceType: uploaded.resource_type,
          format: uploaded.format,
          bytes: uploaded.bytes,
        };
      })
    );

    task.attachments.push(...uploadedAttachments);
    await task.save();
    res.status(201).json({ task, attachments: uploadedAttachments });
  } catch (err) {
    res.status(400).json({ message: err.message || "Unable to upload attachment." });
  }
});

router.post("/", async (req, res) => {
  const { title, description = "", status = "To do", owner } = req.body;

  try {
    const task = await Task.create({
      title,
      description,
      status,
      owner,
      userId: req.user.userId,
    });

    res.status(201).json({ ...task.toObject(), canEdit: true });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, userId: req.user.userId });

    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ message: "Deleted successfully", task });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.put("/:id", async (req, res) => {
  const { title, description, status, owner } = req.body;
  const updates = Object.fromEntries(
    Object.entries({ title, description, status, owner }).filter(
      ([, value]) => value !== undefined
    )
  );

  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.userId },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json({ message: "Task updated successfully", task: { ...task.toObject(), canEdit: true } });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});


export default router;
