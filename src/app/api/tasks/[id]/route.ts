import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const patchSchema = z.object({ title: z.string().trim().min(1).max(120).optional(), description: z.string().max(5000).optional(), status: z.enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]).optional(), priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(), dueDate: z.string().datetime().nullable().optional(), assigneeId: z.string().nullable().optional() }).refine(value => Object.keys(value).length > 0);

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const existing = await prisma.task.findFirst({ where: { id, project: { members: { some: { userId: user.id } } } }, select: { id: true, projectId: true } });
  if (!existing) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  const parsed = patchSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the task fields." }, { status: 400 });
  const input = parsed.data;
  if (input.assigneeId) {
    const member = await prisma.projectMember.findUnique({ where: { projectId_userId: { projectId: existing.projectId, userId: input.assigneeId } } });
    if (!member) return NextResponse.json({ error: "Assignee must belong to this project." }, { status: 400 });
  }
  const task = await prisma.task.update({ where: { id }, data: { ...input, ...(input.dueDate !== undefined ? { dueDate: input.dueDate ? new Date(input.dueDate) : null } : {}) } });
  return NextResponse.json({ task });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { id } = await params;
  const existing = await prisma.task.findFirst({ where: { id, project: { members: { some: { userId: user.id } } }, creatorId: user.id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "Task not found." }, { status: 404 });
  await prisma.task.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
