import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const addMemberSchema = z.object({ email: z.string().trim().email().max(254) });

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const membership = await prisma.projectMember.findUnique({ where: { projectId_userId: { projectId: id, userId: user.id } } });
  if (!membership) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  const members = await prisma.projectMember.findMany({ where: { projectId: id }, include: { user: { select: { id: true, name: true, email: true } } }, orderBy: { joinedAt: "asc" } });
  return NextResponse.json({ members: members.map(({ user: member, role, joinedAt }) => ({ ...member, role, joinedAt })) });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const parsed = addMemberSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  const owner = await prisma.projectMember.findUnique({ where: { projectId_userId: { projectId: id, userId: user.id } } });
  if (!owner || owner.role !== "owner") return NextResponse.json({ error: "Only a project owner can add members." }, { status: 403 });
  const member = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() }, select: { id: true, name: true, email: true } });
  if (!member) return NextResponse.json({ error: "No TaskFlow account uses that email yet." }, { status: 404 });
  try { await prisma.projectMember.create({ data: { projectId: id, userId: member.id, role: "member" } }); }
  catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return NextResponse.json({ error: "That person is already a project member." }, { status: 409 });
    throw error;
  }
  return NextResponse.json({ member }, { status: 201 });
}
