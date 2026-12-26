import jwt from "jsonwebtoken";
import {NextRequest} from "next/server";
import { prisma } from "@/lib/prisma";

export async function getUserFromToken(request: NextRequest) {
    const token = request.cookies.get("token")?.value;
    if (!token) return null;

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET!, {algorithms: ["HS256"]});
    } catch {
        return null;
    }
    if (typeof decoded === "string" || typeof decoded.userID !== "string" || !decoded.userID) {
        return null;
    }

    // Is the pass still current? A password reset raises the number in the database.
    const user = await prisma.user.findUnique({
        where: { id: decoded.userID },
        select: { tokenVersion: true },
    });
    if (!user || user.tokenVersion !== (decoded.tokenVersion ?? 0)) return null;

    return decoded as {userID: string, email: string};
}