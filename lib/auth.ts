import jwt from "jsonwebtoken";
import {NextRequest} from "next/server";


export function getUserFromToken(request:NextRequest){
    const token =request.cookies.get("token")?.value;
    if(!token){
        return null;
    }
    try{
       const decoded= jwt.verify(token,process.env.JWT_SECRET!,{algorithms:["HS256"]});
        // verify can also return plain text; we only accept an object that carries a user id
        if(typeof decoded==="string" || typeof decoded.userID!=="string" || !decoded.userID){
            return null;
        }
        return decoded as {userID : string , email : string};
    }
    catch{
        return null;
    }


}
