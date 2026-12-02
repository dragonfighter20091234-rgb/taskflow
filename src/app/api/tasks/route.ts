import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const status = z.enum(["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"]);
const priority = z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]);
const createSchema = z.object({ title: z.string().trim().min(1).max(120), description: z.string().max(5000).default(""), projectId: z.string().min(1), status: status.default("TODO"), priority: priority.default("MEDIUM"), dueDate: z.string().datetime().nullable().optional(), assigneeId: z.string().nullable().optional() });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const tasks = await prisma.task.findMany({ where: { project: { members: { some: { userId: user.id } } } }, include: { project: { select: { id: true, name: true, color: true } }, assignee: { select: { id: true, name: true, email: true } } }, orderBy: [{ dueDate: "asc" }, { createdAt: "desc" }] });
  return NextResponse.json({ tasks });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the task title and fields." }, { status: 400 });
  const input = parsed.data;
  const member = await prisma.projectMember.findUnique({ where: { projectId_userId: { projectId: input.projectId, userId: user.id } } });
  if (!member) return NextResponse.json({ error: "Project not found." }, { status: 404 });
  if (input.assigneeId) {
    const assigneeMember = await prisma.projectMember.findUnique({ where: { projectId_userId: { projectId: input.projectId, userId: input.assigneeId } } });
    if (!assigneeMember) return NextResponse.json({ error: "Assignee must belong to this project." }, { status: 400 });
  }
  const task = await prisma.task.create({ data: { title: input.title, description: input.description, projectId: input.projectId, creatorId: user.id, assigneeId: input.assigneeId ?? null, status: input.status, priority: input.priority, dueDate: input.dueDate ? new Date(input.dueDate) : null }, include: { project: { select: { id: true, name: true, color: true } }, assignee: { select: { id: true, name: true, email: true } } } });
  return NextResponse.json({ task }, { status: 201 });
}
