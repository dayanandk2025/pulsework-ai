import express from "express";
import mongoose from "mongoose"
import taskRouter from "../../routes/tasks.js"
import requireAuth from "../../middlewares/auth.js";
import {afterAll, beforeAll, describe, expect} from "@jest/globals"
import jwt from "jsonwebtoken"
import request from "supertest"

let app;
let owner;
let token;

describe("Test task based API calls/paths",()=>{
    beforeAll(async()=>{
        app = new express();
        app.use(express.json());
        app.use("/api/tasks",requireAuth,taskRouter);

        await mongoose.connect("mongodb://localhost:27017/TaskNestAI");
        process.env.JWT_SECRET = process.env.JWT_SECRET || 'some-random-long-string';

        owner = "6b0cfe8b62c122e4e2b110b2";
        token = jwt.sign(
            {userId:owner,role:"Member"},
            process.env.JWT_SECRET,
            {expiresIn:"1d"}
        );
    });

    afterAll(async()=>{
        await mongoose.disconnect();
    });


    test("Need to create a new task withour error",async()=>{
        const response = await request(app).
                        post("/api/tasks/").
                        set({"Authorization" : `Bearer ${token}`}).
                        send({
                            "title" : "Audit Sprint API endpoints",
                            "owner" :  owner
                        })
        expect(response.body.title).toBe("Audit Sprint API endpoints");
        expect(response.body.userId).toBe(owner);
    })

    test("Task title is missing/empty",async()=>{
        const response = await request(app).
                        post("/api/tasks/").
                        set({"Authorization" : `Bearer ${token}`}).
                        send({
                            "title" : "",
                            "owner" :  owner
                        })
        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Task validation failed: title: Path `title` is required.");
    })

    test("Updates an existing task",async()=>{
        const created = await request(app).
                        post("/api/tasks/").
                        set({"Authorization" : `Bearer ${token}`} ).
                        send({
                            "title" : "Prepare release notes",
                            "owner" : owner
                        })

        const response = await request(app).
                        put(`/api/tasks/${created.body._id}`).
                        set({"Authorization" : `Bearer ${token}`} ).
                        send({
                            "title" : "Publish Q4 release notes"
                        })

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Task updated successfully");
        expect(response.body.task.title).toBe("Publish Q4 release notes");
    })

    test("Deletes an existing task",async()=>{
        const created = await request(app).
                        post("/api/tasks/").
                        set({"Authorization" : `Bearer ${token}`} ).
                        send({
                            "title" : "Archive legacy webhook",
                            "owner" : owner
                        })

        const response = await request(app).
                        delete(`/api/tasks/${created.body._id}`).
                        set({"Authorization" : `Bearer ${token}`})

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Deleted successfully");
        expect(response.body.task._id).toBe(created.body._id);
    })
})
