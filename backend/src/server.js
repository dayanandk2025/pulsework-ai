import express from "express";
import taskRouter from './routes/tasks.js'
import userRouter from "./routes/users.js";
import authRouter from "./routes/auth.js"
import workSpaceRouter from "./routes/workspace.js";
import cors from "cors" 
import mongoose from "mongoose"
import requireAuth from "./middlewares/auth.js";
import aiRouter from "./routes/ai.js"
import aiRateLimiter from "./middlewares/rateLimit.js";
import http from "http"
import {Server} from "socket.io"
import socketHandler from "./sockets/socket.js";
import createWorkspaceHandler from "./sockets/workspaceHandler.js";
import socketAuth from "./sockets/socketAuth.js"
import logger from "./config/logger.js";
import morgan from "morgan";

const app=express();
const server = http.createServer(app)
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || "0.0.0.0";
const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:5173";

const io = new Server(server, {
    cors: { origin: corsOrigin }
})
const workspaceHandler = createWorkspaceHandler(io)
app.set("io", io)
app.set("workspaceHandler", workspaceHandler)
io.use(socketAuth);
socketHandler(io, workspaceHandler);

app.use(
    morgan("combined",{
        stream:{
            write:(message)=>{
                logger.http(message.trim())
            }
        }
    })
)
//Middleware
app.use(cors())
app.use(express.json())

app.use((req,res,next)=>{
    logger.info("Recieved Request", { method: req.method, path: req.path });
    next();// if we dont add next() then the request is always in pending status,it must be present inside a middleware
})


app.get("/api/health",(req,res)=>{
    res.json({
        application:"PulseWorks AI",
        status:"running"
    });
});


app.use('/api/tasks', requireAuth, taskRouter);
app.use("/api/users", userRouter);
app.use("/api/auth", authRouter);
app.use("/api/ai", requireAuth, aiRateLimiter ,aiRouter);
app.use("/api/workspaces",requireAuth, workSpaceRouter)

app.get("/",(req,res)=>{
    res.json({
        Name:"Arun",
    });
});

// app.listen(3000, () =>{
//     console.log("API running at http://localhost:3000");
// })


mongoose.connect(process.env.MONGO_URL).then(()=>{
    logger.info("MongoDB connected");
    server.listen(port, host, ()=>{
        logger.info(`API running at http://${host}:${port}`);
    });
}).catch((error)=>{
    logger.error("Could not start the application", { error: error.message });
    process.exit(1)
})
