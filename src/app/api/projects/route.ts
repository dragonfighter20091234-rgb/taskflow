import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const schema = z.object({ name: z.string().trim().min(2).max(80), color: z.enum(["violet", "coral", "blue", "amber"]).default("violet") });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const projects = await prisma.project.findMany({ where: { members: { some: { userId: user.id } } }, include: { _count: { select: { tasks: true } }, members: { include: { user: { select: { id: true, name: true, email: true } } } } }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Project name must be between 2 and 80 characters." }, { status: 400 });
  const project = await prisma.project.create({ data: { ...parsed.data, members: { create: { userId: user.id, role: "owner" } } } });
  return NextResponse.json({ project }, { status: 201 });
}
