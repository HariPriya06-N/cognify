import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest,NextResponse } from "next/server";

const adapter=new PrismaPg({connectionString:process.env.DATABASE_URL});
const prisma=new PrismaClient({adapter});

export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){

    const {id}=await params;
    const decoded=getUserFromToken(request);
    if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401});
    }

    const getWorkspace=await prisma.workspace.findUnique({
        where : {id:id}
    });
    if(!getWorkspace || getWorkspace.userId !== decoded.userID){
        return Response.json({message:"Not Found"},{status:404});
    }

       const getNotes=await prisma.note.findMany({
        where :{workspaceId:id},
        orderBy:{ updatedAt:"desc" },
        include:{
            resource:{ select:{ title:true } }
        }
    })

    return Response.json({getNotes},{status:200})
}

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){

    const {id}=await params;
    const body=await request.json();
    const {title,content,resourceId}=body;
     const decoded=getUserFromToken(request);
    if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401});
    }

    const getWorkspace=await prisma.workspace.findUnique({
        where : {id:id}
    });
    if(!getWorkspace || getWorkspace.userId !== decoded.userID){
        return Response.json({message:"Not Found"},{status:404});
    }

    if(!title){
        return Response.json({message:"Title is required"},{status:400});
    }
   if(resourceId){
    const getResource=await prisma.resource.findUnique({
        where:{id:resourceId}
    })

    if(!getResource || getResource.workspaceId!==getWorkspace.id){
        return Response.json({message:"Resource not found "},{status:404})
    }
   }

   


    const newNote=await prisma.note.create({
        data:{
            workspaceId:id,
            title:String(title),
            content,
            resourceId:resourceId
        }
    })
    return Response.json({message:"Notes Sucessfully Created !!!",newNote},{status:201});

}