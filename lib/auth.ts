import jwt from "jsonwebtoken";
import {NextRequest} from "next/server";


export function getUserFromToken(request:NextRequest){
    const token =request.cookies.get("token")?.value;
    if(!token){
        return null;
    }
    try{
       const decoded= jwt.verify(token,process.env.JWT_SECRET!);
        return decoded as {userID : string , email : string};
    }
    catch{
        return null;
    }


}
