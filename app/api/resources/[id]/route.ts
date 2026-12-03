import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";


const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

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

    const body=await request.json()
    const {title,url,status}=body;
    const updateResource=await prisma.resource.update({
        where:{id:id},
        data:{
            title:title??getResource.title,
            url:url??getResource.url,
            status:status??getResource.status
        }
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
