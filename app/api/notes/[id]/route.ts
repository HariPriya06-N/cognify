import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest,NextResponse } from "next/server";

const adapter=new PrismaPg({connectionString: process.env.DATABASE_URL});
const prisma=new PrismaClient({adapter});

export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;
    const decoded=getUserFromToken(request);
    if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401})
    }

    const getNote=await prisma.note.findUnique({
        where :{id:id},
         include:{
            resource:{ select:{ title:true } }
        }
    });
    if(!getNote){
        return Response.json({message:"Not Found"},{status:404});
    }

    const getWorkspace=await prisma.workspace.findUnique({
        where :{id:getNote.workspaceId}
    });
     if(!getWorkspace|| getWorkspace.userId !== decoded.userID){
    return Response.json({message : "Not Found"}, {status : 404});
  }

  return Response.json({getNote},{status:200})

  
}

export async function PUT(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;
    const decoded=getUserFromToken(request);
    if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401});
    }

    const getNote=await prisma.note.findUnique({
        where:{id:id}
    });
    if(!getNote){
        return Response.json({message:"Not Found"},{status:404});
    }

    const getWorkspace=await prisma.workspace.findUnique({
        where:{id:getNote.workspaceId}
    })

    if(!getWorkspace|| getWorkspace.userId!==decoded.userID){
        return Response.json({message:"Not Found"},{status:404});
    }

    

    const body=await request.json();
    const{title,content,resourceId}=body;
     if(resourceId){
    const getResource=await prisma.resource.findUnique({
        where:{id:resourceId}
    })

    if(!getResource || getResource.workspaceId!==getWorkspace.id){
        return Response.json({message:"Resource not found "},{status:404})
    }
   }
    const updateNote=await prisma.note.update({
        where:{id:id},
        data:{
            title:title??getNote.title,
            content:content??getNote.content,
            resourceId
        }
    })

    const changed=updateNote.title!==getNote.title || updateNote.content!==getNote.content;

    if(changed){
        const data={lastNoteId:id, lastItemType:"NOTE" as const};
        try{
            await prisma.checkpoint.upsert({
                where:{workspaceId:getNote.workspaceId},
                update:data,
                create:{workspaceId:getNote.workspaceId, ...data}
            });
        }catch(error){
            console.error("Checkpoint update failed",error);
        }
    }

    return Response.json({message:"Note Updated Successfully",updateNote},{status:200})
}

export async function DELETE(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;
    const decoded=getUserFromToken(request);
     if(!decoded){
        return Response.json({message:"Not Authorized"},{status:401})
    }
      const getNote=await prisma.note.findUnique({
        where:{id:id}
    });
    if(!getNote){
        return Response.json({message:"Not Found"},{status:404});
    }

    
    const getWorkspace=await prisma.workspace.findUnique({
        where:{id:getNote.workspaceId}
    })

    if(!getWorkspace|| getWorkspace.userId!==decoded.userID){
        return Response.json({message:"Not Found"},{status:404});
    }


await prisma.note.delete({where:{id:id}});
return Response.json({message:"Note Deleted Successfully"},{status:200});

}