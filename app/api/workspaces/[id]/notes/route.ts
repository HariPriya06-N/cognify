import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest,NextResponse } from "next/server";
import { badRequest, cleanText, readJson } from "@/lib/validate";

const MAX_NOTE_CHARS = 200000;

export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){

    const {id}=await params;
    const decoded=await getUserFromToken(request);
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
     const decoded=await getUserFromToken(request);
    if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401});
    }

    const getWorkspace=await prisma.workspace.findUnique({
        where : {id:id}
    });
    if(!getWorkspace || getWorkspace.userId !== decoded.userID){
        return Response.json({message:"Not Found"},{status:404});
    }

       const body=await readJson(request);
    if(!body) return badRequest("Send a JSON body");

    const title=cleanText(body.title,1,200);
    if(!title) return badRequest("Title is required (1 to 200 characters)");

    let content="";
    if(body.content !== undefined && body.content !== null){
        if(typeof body.content !== "string" || body.content.length > MAX_NOTE_CHARS){
            return badRequest("Content must be text up to 200,000 characters");
        }
        content=body.content;
    }

    let resourceId: string | undefined = undefined;
    if(body.resourceId !== undefined && body.resourceId !== null && body.resourceId !== ""){
        if(typeof body.resourceId !== "string"){
            return badRequest("resourceId must be a resource ID");
        }
        const getResource=await prisma.resource.findUnique({
            where:{id:body.resourceId}
        })
        if(!getResource || getResource.workspaceId!==getWorkspace.id){
            return Response.json({message:"Resource not found"},{status:404})
        }
        resourceId=body.resourceId;
    }

    const newNote=await prisma.note.create({
        data:{ workspaceId:id, title, content, resourceId }
    })
    return Response.json({message:"Notes Sucessfully Created !!!",newNote},{status:201});

}