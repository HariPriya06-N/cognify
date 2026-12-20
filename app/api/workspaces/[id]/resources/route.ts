import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse,after } from "next/server";
import {supabase} from "@/lib/supabase";
import { extractPdfText, indexText } from "@/lib/ingest";
import { assertSafeUrl } from "@/lib/safe-url";
import { extractArticleText } from "@/lib/extract-article";


import { badRequest, cleanText, readJson } from "@/lib/validate";

const RESOURCE_TYPES = ["ARTICLE", "VIDEO"];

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
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return badRequest("Send the title and a PDF file");
  }
  const title=cleanText(formData.get("title"), 1, 200);
  const file=formData.get("file");

  if (!title || !(file instanceof File)) {
  return badRequest("Title (1 to 200 characters) and a file are required");
}

if (file.type !== "application/pdf") {
  return Response.json({ message: "Only PDF files are allowed" }, { status: 400 });
}

if (file.size > 10 *1024*1024) {
  return Response.json({ message: "File too large (max 10 MB)" }, { status: 400 });
}

const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
const filePath = `${decoded.userID}/${id}/${Date.now()}-${safeName}`;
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
    title,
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

  const body = await readJson(request);
  if (!body) return badRequest("Send a JSON body");

  const title = cleanText(body.title, 1, 200);
  const url = cleanText(body.url, 1, 2000);
  const type = body.type;

  if (!title || !url || typeof type !== "string") {
    return badRequest("Title (1 to 200 characters), type and url are required");
  }
  if (!RESOURCE_TYPES.includes(type)) {
    return badRequest("Type must be ARTICLE or VIDEO for a link (PDFs are uploaded as files)");
  }
  try {
    await assertSafeUrl(url);
  } catch (err) {
    return badRequest(err instanceof Error ? err.message : "Invalid link");
  }

  const alreadyAdded = await prisma.resource.findFirst({
    where: { workspaceId: id, url },
  });
  if (alreadyAdded) {
    return Response.json({ message: "This link is already in this workspace" }, { status: 409 });
  }

  const newResource=await prisma.resource.create({
    data:{
        workspaceId:id,
        title,
        type: type as "ARTICLE" | "VIDEO",
        url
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
  where:{workspaceId:id},
  include:{ _count:{ select:{ chunks:true } } } // how many searchable pieces each resource has
})
return Response.json({getResources},{status:200})

}

