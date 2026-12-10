import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse,after } from "next/server";
import {supabase} from "@/lib/supabase";
import { extractPdfText, indexText } from "@/lib/ingest";
import { assertSafeUrl } from "@/lib/safe-url";
import { extractArticleText } from "@/lib/extract-article";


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

let indexing = "started";
try {
  const text = await extractPdfText(new Uint8Array(bytes));
  if (text.trim().length < 50) {
    indexing = "no_text";
  } else {
    after(async () => {
      try {
        await indexText({ workspaceId: id, resourceId: newResource.id }, text);
      } catch (err) {
        console.error("Indexing failed for resource", newResource.id, err);
      }
    });
  }
} catch (err) {
  console.error("PDF text extraction failed", err);
  indexing = "failed";
}

return Response.json({ message: "PDF uploaded successfully", newResource, indexing }, { status: 201 });
}

  const body = await request.json();
  const { title, type, url } = body;

  if (!title || !type || !url) {
    return Response.json({ message: "Title, type and url are required" }, { status: 400 });
  }
  try {
    await assertSafeUrl(String(url));
  } catch (err) {
    return Response.json(
      { message: err instanceof Error ? err.message : "Invalid link" },
      { status: 400 }
    );
  }

  const newResource=await prisma.resource.create({
    data:{
        workspaceId:id,
        title:title,
        type:type,
        url:url
    }
  })
  let indexing = "skipped";
  if (type === "ARTICLE") {
    indexing = "started";
    try {
      const text = await extractArticleText(String(url));
      if (text.trim().length < 50) {
        indexing = "no_text";
      } else {
        after(async () => {
          try {
            await indexText({ workspaceId: id, resourceId: newResource.id }, text);
          } catch (err) {
            console.error("Indexing failed for resource", newResource.id, err);
          }
        });
      }
    } catch (err) {
      console.error("Article extraction failed", err);
      indexing = "failed";
    }
  }

  return Response.json(
    { message: "Resource Created Successfully!!!", newResource, indexing },
    { status: 201 }
  );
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

