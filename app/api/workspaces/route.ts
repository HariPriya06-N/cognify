import { prisma } from "@/lib/prisma";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";
import { badRequest, cleanText, readJson } from "@/lib/validate";

export async function POST(request: NextRequest) {
  const decoded = await getUserFromToken(request);

  if (!decoded) {
    return Response.json({ message: "Not Authenticated" }, { status: 401 });
  }

  const body = await readJson(request);
  if (!body) return badRequest("Send a JSON body");

  const name = cleanText(body.name, 1, 100);
  if (!name) return badRequest("Name is required (1 to 100 characters)");

  let description: string | undefined;
  if (body.description !== undefined && body.description !== null) {
    const text = cleanText(body.description, 0, 500);
    if (text === null) return badRequest("Description must be text up to 500 characters");
    description = text;
  }

  const workspace = await prisma.workspace.create({
    data: {
      userId: decoded.userID,
      name,
      description,
    },
  });
  return Response.json(
    {
      message: "Workspace Created Successfully !!!",
      workspace: {
        id: workspace.id,
        name: workspace.name,
        description: workspace.description,
        createdAt: workspace.createdAt,
      },
    },
    { status: 201 },
  );
}

export async function GET(request : NextRequest){

    const decoded = await getUserFromToken(request);
    if(!decoded ){
        return Response.json(
            {message : "Not AUthenticated "},
            {status : 401}

        )
    }


    const getWorkspaces= await prisma.workspace.findMany({
        where : { userId : decoded.userID },
        orderBy : { createdAt : "desc" },
        select : {
            id : true,
            name: true,
            description : true,
            createdAt: true,
            _count : { select : { resources : true, notes : true } },
            checkpoint : {
                select : {
                    lastItemType : true,
                    updatedAt : true,
                    lastResourceId : true,
                    lastNoteId : true,
                    lastResource : { select : { title : true } },
                    lastNote : { select : { title : true } }
                }
            }
        }
    })

    return Response.json({
        workspace : getWorkspaces
    })
}
