import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest,NextResponse } from "next/server";
import { badRequest, cleanText, readJson } from "@/lib/validate";

const MAX_NOTE_CHARS = 200000;

export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;
    const decoded=await getUserFromToken(request);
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
    const decoded=await getUserFromToken(request);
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

    

    const body=await readJson(request);
    if(!body) return badRequest("Send a JSON body");

    let title=getNote.title;
    if(body.title !== undefined){
        const text=cleanText(body.title,1,200);
        if(!text) return badRequest("Title must be 1 to 200 characters");
        title=text;
    }

    let content=getNote.content;
    if(body.content !== undefined){
        if(typeof body.content !== "string" || body.content.length > MAX_NOTE_CHARS){
            return badRequest("Content must be text up to 200,000 characters");
        }
        content=body.content;
    }

    // undefined = leave the link alone, null = unlink, text = link to that resource
    let resourceId: string | null | undefined = undefined;
    if(body.resourceId === null){
        resourceId=null;
    }else if(body.resourceId !== undefined){
        if(typeof body.resourceId !== "string" || !body.resourceId){
            return badRequest("resourceId must be a resource ID or null");
        }
        const getResource=await prisma.resource.findUnique({
            where:{id:body.resourceId}
        })
        if(!getResource || getResource.workspaceId!==getWorkspace.id){
            return Response.json({message:"Resource not found"},{status:404})
        }
        resourceId=body.resourceId;
    }

    const updateNote=await prisma.note.update({
        where:{id:id},
        data:{ title, content, resourceId }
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
    const decoded=await getUserFromToken(request);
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