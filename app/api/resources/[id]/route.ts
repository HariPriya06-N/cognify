import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { badRequest, cleanText, readJson } from "@/lib/validate";

const STATUSES = ["NOT_STARTED", "IN_PROGRESS", "DONE"];

export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;
    
    const decoded=getUserFromToken(request);

    if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401})
    }

      const getResource=await prisma.resource.findUnique({
        where: {id:id}
    })

    if(!getResource){
        return Response.json({message:"Not Found"},{status:404})
    }

    const getWorkspace= await prisma.workspace.findUnique({
    where : {id :getResource.workspaceId},
  });

  if(!getWorkspace|| getWorkspace.userId !== decoded.userID){
    return Response.json({message : "Not Found"}, {status : 404});
  }

 let signedUrl = null;
if (getResource.type === "PDF") {
  const { data } = await supabase.storage
    .from("resources")
    .createSignedUrl(getResource.url, 3600);
  signedUrl = data?.signedUrl ?? null;
}

return Response.json({ getResource, signedUrl }, { status: 200 });

}

export async function PUT(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;

    
    const decoded=getUserFromToken(request);
    if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401})
    }

     const getResource=await prisma.resource.findUnique({
        where: {id:id}
    })
     if(!getResource){
        return Response.json({message:"Not Found"},{status:404})
    }

     const getWorkspace= await prisma.workspace.findUnique({
    where : {id :getResource.workspaceId},
  });

  if(!getWorkspace|| getWorkspace.userId !== decoded.userID){
    return Response.json({message : "Not Found"}, {status : 404});
  }

    const body=await readJson(request);
    if(!body) return badRequest("Send a JSON body");

    // the link (for a PDF: its file path) is never changed here
    if(body.url !== undefined && body.url !== getResource.url){
        return badRequest("The link of a resource cannot be changed. Add a new resource instead.");
    }

    let title=getResource.title;
    if(body.title !== undefined){
        const text=cleanText(body.title,1,200);
        if(!text) return badRequest("Title must be 1 to 200 characters");
        title=text;
    }

    let status=getResource.status;
    if(body.status !== undefined){
        if(typeof body.status !== "string" || !STATUSES.includes(body.status)){
            return badRequest("Status must be NOT_STARTED, IN_PROGRESS or DONE");
        }
        status=body.status as typeof getResource.status;
    }

    const updateResource=await prisma.resource.update({
        where:{id:id},
        data:{ title, status }
    })
    return Response.json({updateResource},{status:200})
}

export async function DELETE(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;
    const decoded=getUserFromToken(request);
    if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401});
    }

    const getResource=await  prisma.resource.findUnique({
        where:{id:id}
    })

    if(!getResource){
        return Response.json({message:"Not Found"},{status:404})
    }

      const getWorkspace= await prisma.workspace.findUnique({
    where : {id :getResource.workspaceId},
  });

  if(!getWorkspace|| getWorkspace.userId !== decoded.userID){
    return Response.json({message : "Not Found"}, {status : 404});
  }

  if(getResource.type==="PDF"){
    const {error}=await supabase.storage
      .from("resources")
      .remove([getResource.url]);
    if(error){
      return Response.json({message:"Could not delete file"},{status:500});
    }
  }

  const deleteResource=await prisma.resource.delete({
    where : {id:id}
  });

  return Response.json({message:"Resource Deleted Successfully !!!"},{status:200})


}
