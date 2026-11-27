import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;
    const decoded=getUserFromToken(request);
    if(!decoded){
    return NextResponse.json({message:"Not Authorized"},{status:401})
}
  const getWorkspace= await prisma.workspace.findUnique({
    where : {id :id},
  });

  if(!getWorkspace|| getWorkspace.userId !== decoded.userID){
    return Response.json({message : "Not Found"}, {status : 404});
  }

  const body=await request.json();
  const{title,type,url}=body;
  const newResource=await prisma.resource.create({
    data:{
        workspaceId:id,
        title:title,
        type:type,
        url:url
    }
  })
  return Response.json({message:"Resource Created Successfully!!!",newResource},{status:201})
}


export async function GET(request:NextRequest,{params}:{params:Promise<{id:string}>}){

const {id}=await params;
const decoded =getUserFromToken(request);
if(!decoded){
  return NextResponse.json({message:"Not Authorized"},{status:401})
}
const getWorkspace=await prisma.workspace.findUnique({
where :{id:id},
});

if(!getWorkspace || getWorkspace.userId!==decoded.userID){
  return Response.json({message:"Not Found"},{status:404});
}

const getResources=await prisma.resource.findMany({
  where:{workspaceId:id}
})
return Response.json({getResources},{status:200})

}

