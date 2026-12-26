import { getUserFromToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest } from "next/server";

type Context = { params: Promise<{ id: string }> };

// Is this workspace owned by this user?
async function findOwnWorkspace(workspaceId: string, userId: string) {
    return prisma.workspace.findFirst({
        where: { id: workspaceId, userId: userId }
    });
}

export async function GET(request: NextRequest, { params }: Context) {
    const { id } = await params;
    const decoded = await getUserFromToken(request);
    if (!decoded) {
        return Response.json({ message: "Not Authorized" }, { status: 401 });
    }
    if (!(await findOwnWorkspace(id, decoded.userID))) {
        return Response.json({ message: "Not Found" }, { status: 404 });
    }

    const checkpoint = await prisma.checkpoint.findUnique({
        where: { workspaceId: id },
        include: {
            lastResource: { select: { title: true } },
            lastNote: { select: { title: true } }
        }
    });

    return Response.json({ checkpoint }, { status: 200 });
}

export async function PUT(request: NextRequest, { params }: Context) {
    const { id } = await params;
    const decoded = await getUserFromToken(request);
    if (!decoded) {
        return Response.json({ message: "Not Authorized" }, { status: 401 });
    }
    if (!(await findOwnWorkspace(id, decoded.userID))) {
        return Response.json({ message: "Not Found" }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    const resourceId = body?.resourceId;
    const noteId = body?.noteId;
    const itemId = resourceId ?? noteId;
    if ((resourceId && noteId) || typeof itemId !== "string" || !itemId) {
        return Response.json({ message: "Send resourceId or noteId" }, { status: 400 });
    }

    // The item must be inside THIS workspace
    const where = { id: itemId, workspaceId: id };
    const item = resourceId
        ? await prisma.resource.findFirst({ where })
        : await prisma.note.findFirst({ where });
    if (!item) {
        return Response.json({ message: "Not Found" }, { status: 404 });
    }

    const data = resourceId
        ? { lastResourceId: itemId, lastItemType: "RESOURCE" as const }
        : { lastNoteId: itemId, lastItemType: "NOTE" as const };

    const checkpoint = await prisma.checkpoint.upsert({
        where: { workspaceId: id },
        update: data,
        create: { workspaceId: id, ...data }
    });

    return Response.json({ checkpoint }, { status: 200 });
}