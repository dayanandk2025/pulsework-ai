import requireAuth from "../../middlewares/auth.js";
import { expect, test, describe, jest } from '@jest/globals'
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

describe("Testing Authentication requirement middleware",()=>{
    let req;
    let res;
    let next;

    res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn()
    }

    next = jest.fn()

    test("Auth head is missing",()=>{
        req = {
        headers: {}
    };
        requireAuth(req,res,next)
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message:"Login required"});
        expect(next).not.toHaveBeenCalled();
    })

    test("Auth token structure is Inavlid",()=>{
        req = {
        headers: {authorization:"tokenGoesHere"}
        };
        requireAuth(req,res,next)
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message:"Login required"});
        expect(next).not.toHaveBeenCalled();
    })

    test("Auth token is invalid",()=>{
        req = {
        headers: {authorization:"Bearer tokenGoesHere"}
        };
        requireAuth(req,res,next)
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message:"Invalid or expired token"});
        expect(next).not.toHaveBeenCalled();
    })

    test("Auth token is valid",()=>{
        const token = jwt.sign({userId:"user-id", role:"member"}, process.env.JWT_SECRET);
        req = {
        headers: {authorization:`Bearer ${token}`}
        };
        res.status.mockClear();
        res.json.mockClear();
        next.mockClear();
        requireAuth(req,res,next)
        expect(req.user.userId).toBe("user-id");
        expect(req.user.role).toBe("member");
        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
        expect(res.json).not.toHaveBeenCalled();
    })


})
