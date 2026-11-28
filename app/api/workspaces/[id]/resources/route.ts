import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import {supabase} from "@/lib/supabase";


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


  const contentType = request.headers.get("content-type") || "";
if (contentType.includes("multipart/form-data")) {
  const formData=await request.formData();
  const title=formData.get("title");
  const file=formData.get("file");

  if (!title || !(file instanceof File)) {
  return Response.json({ message: "Title and file are required" }, { status: 400 });
}

if (file.type !== "application/pdf") {
  return Response.json({ message: "Only PDF files are allowed" }, { status: 400 });
}

if (file.size > 10 *1024*1024) {
  return Response.json({ message: "File too large (max 10 MB)" }, { status: 400 });
}

const filePath = `${decoded.userID}/${id}/${Date.now()}-${file.name}`;
const bytes = await file.arrayBuffer();
const { error } = await supabase.storage
  .from("resources")
  .upload(filePath, bytes, { contentType: "application/pdf" });

  if (error) {
  return Response.json({ message: "Upload failed" }, { status: 500 });
}

const newResource = await prisma.resource.create({
  data: {
    workspaceId: id,
    title: String(title),
    type: "PDF",
    url: filePath,
  },
});

return Response.json({ message: "PDF uploaded successfully", newResource }, { status: 201 });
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

