import rateLimit from "express-rate-limit";

const aiRateLimiter=rateLimit({
    windowMs:5*60*1000,
    max:5,
    keyGenerator:(req)=>{
        return req.user.userId;
    },
    handler:(req,res)=>{
        res.status(429).json({message:"Too many requests,please try again later"});
    }
})

export default aiRateLimiter;

//ai rate limiter is tracked based on user id 
//for example,if oner user id have three logins and usage is decided by usage of 
//three logins bcoz all are logged in same user id
