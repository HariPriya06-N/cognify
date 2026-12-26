import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { getUserFromToken } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { badRequest, cleanText, readJson } from "@/lib/validate";
import { FILE_TYPES } from "@/lib/file-types";

export async function GET(
  request: NextRequest,
  { params }: { params:  Promise<{ id: string } >},
) {
    const {id} =await  params;
  const decoded = await getUserFromToken(request);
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
    const decoded = await getUserFromToken(request);
    if(!decoded){
        return Response.json({message : "Not Authenticated"}, {status : 401});
    }

    const getWorkspace= await prisma.workspace.findUnique({
        where : {id : id},
    });

    if(!getWorkspace || getWorkspace.userId !== decoded.userID){
        return Response.json({ message : "Not Found"}, {status : 404});
    }

    const body = await readJson(request);
    if(!body) return badRequest("Send a JSON body");

    let name = getWorkspace.name;
    if(body.name !== undefined && body.name !== null){
        const text = cleanText(body.name, 1, 100);
        if(!text) return badRequest("Name must be 1 to 100 characters");
        name = text;
    }

    let description = getWorkspace.description;
    if(body.description !== undefined && body.description !== null){
        const text = cleanText(body.description, 0, 500);
        if(text === null) return badRequest("Description must be text up to 500 characters");
        description = text;
    }

    const updateWorkspace = await prisma.workspace.update({
        where : { id : id },
        data : { name, description }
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
    const decoded = await getUserFromToken(request);
    const {id}=await params;
    if(!decoded ){
        return Response.json({message : "Not Authenticated"}, {status : 401});
    }

    const getWorkspace = await prisma.workspace.findUnique({
        where : {id : id}
    });

    if(!getWorkspace|| getWorkspace.userId !== decoded.userID ){
        return Response.json({message : "Not Found"}, {status : 404})
    }

       const pdfs = await prisma.resource.findMany({
        where : {workspaceId : id, type : { in : [...FILE_TYPES] }},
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