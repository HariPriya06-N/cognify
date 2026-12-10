import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromToken } from "@/lib/auth";
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
import {supabase} from "@/lib/supabase";


export async function GET(
  request: NextRequest,
  { params }: { params:  Promise<{ id: string } >},
) {
    const {id} =await  params;
  const decoded = getUserFromToken(request);
  if (!decoded) {
    return Response.json({ message: "Not Authenticated" }, { status: 401 });
  }

  const getWorkspace= await prisma.workspace.findUnique({
    where : {id :id},
  });

  if(!getWorkspace|| getWorkspace.userId !== decoded.userID){
    return Response.json({message : "Not Found"}, {status : 404});
  }

  return Response.json ({
    id : getWorkspace.id,
    name : getWorkspace.name,
    description : getWorkspace.description,
    createdAt: getWorkspace.createdAt
  }, {status: 200})
  

}


export async function PUT(request : NextRequest, {params}: {params : Promise<{id : string}>}){
    const {id} = await params;
    const body = await request.json();
    const {name, description}= body;
    const decoded = getUserFromToken(request);
    if(!decoded){
        return Response.json({message : "Not Authenticated"}, {status : 401});
    }

    const getWorkspace= await prisma.workspace.findUnique({
        where : {id : id},
    });

    if(!getWorkspace || getWorkspace.userId !== decoded.userID){
        return Response.json({ message : "Not Found"}, {status : 404});
    }

    const updateWorkspace = await prisma.workspace.update({
        where : { id : id },
        data :{
        name : name ?? getWorkspace.name,
        description :description ?? getWorkspace.description
        }

    });
    return Response.json({
        id : updateWorkspace.id,
        name : updateWorkspace.name ,
        description : updateWorkspace.description,
        createdAt: updateWorkspace.createdAt,
        updatedAt: updateWorkspace.updatedAt
    })
}


export async function DELETE(request : NextRequest , {params}: {params : Promise <{id : string}>}){
    const decoded = getUserFromToken(request);
    const {id}=await params;
    if(!decoded ){
        return Response.json({message : "Not Authenticated"}, {status : 401});
    }

    const getWorkspace = await prisma.workspace.findUnique({
        where : {id : id}
    });

    if(!getWorkspace|| getWorkspace.userId !== decoded.userID ){
        return Response.json({message : " Not Found"}, {status : 404})
    }

       const pdfs = await prisma.resource.findMany({
        where : {workspaceId : id, type : "PDF"},
        select : {url : true},
    });
    const filePaths = pdfs.map((r) => r.url).filter((u): u is string => !!u);

    const deleteWorkspace= await prisma.workspace.delete({
        where : {id : id}
  });

    if (filePaths.length > 0) {
        const { error } = await supabase.storage.from("resources").remove(filePaths);
        if (error) console.error("Could not remove PDF files for workspace", id, error);
    }

  return Response.json({message : "Deleted Successfully"}, {status : 200});
}