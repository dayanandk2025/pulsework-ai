import jwt from "jsonwebtoken";
import logger from "../config/logger.js";

const requireAuth=(req,res,next)=>{
    const header=req.headers.authorization;
    if(!header|| !header.startsWith("Bearer ")){
        return res.status(401).json({message:"Login required"});
    }

    const token=header.split(" ")[1];

    try{
        req.user=jwt.verify(token,process.env.JWT_SECRET);
        next();
    }catch(err){
        logger.error("Authentication failed", { error: err.message });
        res.status(401).json({message:"Invalid or expired token"});
    }
};

export default requireAuth;
