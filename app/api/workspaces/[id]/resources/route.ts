import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse,after } from "next/server";
import {supabase} from "@/lib/supabase";
import { extractFileText, indexText } from "@/lib/ingest";
import { assertSafeUrl } from "@/lib/safe-url";
import { extractArticleText } from "@/lib/extract-article";


import { badRequest, cleanText, readJson } from "@/lib/validate";

const RESOURCE_TYPES = ["ARTICLE", "VIDEO"];

const MAX_FILE_BYTES = 4 * 1024 * 1024; // Vercel rejects requests over 4.5 MB

const FILE_KINDS = {
  pdf: { type: "PDF", mime: "application/pdf" },
  docx: { type: "DOCX", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  txt: { type: "TXT", mime: "text/plain; charset=utf-8" },
} as const;

// the name can lie, so also look at the first bytes
function looksRight(type: string, bytes: Uint8Array) {
  const start = String.fromCharCode(...bytes.slice(0, 4));
  if (type === "PDF") return start === "%PDF";
  if (type === "DOCX") return start.startsWith("PK"); // a .docx is a zip
  return !bytes.includes(0); // plain text has no zero bytes
}

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
    const {id}=await params;
    const decoded=await getUserFromToken(request);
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
  } catch (error) {
    console.error("Upload read failed:", request.headers.get("content-type"), error);
    return badRequest("Could not read the upload. Send a title and a file.");
  }
  const title=cleanText(formData.get("title"), 1, 200);
  const file=formData.get("file");

  if (!title || !(file instanceof File)) {
  return badRequest("Title (1 to 200 characters) and a file are required");
}

const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
if (extension !== "pdf" && extension !== "docx" && extension !== "txt") {
  return badRequest("Only PDF, Word (.docx) and TXT files are allowed");
}
const kind = FILE_KINDS[extension];

if (file.size > MAX_FILE_BYTES) return badRequest("File too large (max 4 MB)");

const bytes = await file.arrayBuffer();
if (!looksRight(kind.type, new Uint8Array(bytes))) {
  return badRequest(`This does not look like a real .${extension} file`);
}

const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
const filePath = `${decoded.userID}/${id}/${Date.now()}-${safeName}`;
const { error } = await supabase.storage
  .from("resources")
  .upload(filePath, bytes, { contentType: kind.mime });
if (error) {
  console.error("Upload failed", error);
  return Response.json({ message: "Upload failed" }, { status: 500 });
}

const newResource = await prisma.resource.create({
  data: { workspaceId: id, title, type: kind.type, url: filePath },
});

let indexing = "started";
try {
  const text = await extractFileText(kind.type, new Uint8Array(bytes));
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
  console.error("Text extraction failed", err);
  indexing = "failed";
}

return Response.json({ message: "File uploaded successfully", newResource, indexing }, { status: 201 });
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
const decoded =await getUserFromToken(request);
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
  include:{ _count:{ select:{ chunks:true } } }, // how many searchable pieces each resource has
  orderBy:{ createdAt:"desc" }
})
return Response.json({getResources},{status:200})

}

