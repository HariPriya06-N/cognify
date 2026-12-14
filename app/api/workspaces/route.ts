import { PrismaClient } from "@/app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { getUserFromToken } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

export async function POST(request: NextRequest) {
  const decoded = getUserFromToken(request);

  if (!decoded) {
    return Response.json({ message: "Not Authenticated" }, { status: 401 });
  }

  const body = await request.json();
  const { name, description } = body;

  const workspace = await prisma.workspace.create({
    data: {
      userId: decoded.userID,
      name: name,
      description: description,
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

    const decoded = getUserFromToken(request);
    if(!decoded ){
        return Response.json(
            {message : "Not AUthenticated "},
            {status : 401}

        )
    }


    const getWorkspaces= await prisma.workspace.findMany({
        where : { userId : decoded.userID },
        select : {
            id : true,
            name: true,
            description : true,
            createdAt: true,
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
