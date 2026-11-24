import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WorkspaceService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, name: string) {
    const slug = this.generateSlug(name);

    const workspace = await this.prisma.workspace.create({
      data: {
        name,
        slug,
        ownerId: BigInt(userId),
        members: {
          create: { userId: BigInt(userId), role: 'owner' },
        },
      },
    });

    return this.serialize(workspace, 'owner');
  }

  async findAllForUser(userId: number) {
    const memberships = await this.prisma.workspaceMember.findMany({
      where: { userId: BigInt(userId) },
      include: { workspace: true },
    });

    return memberships.map((m) =>
      this.serialize(m.workspace, m.role),
    );
  }

  async findOne(workspaceId: number, userId: number) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: BigInt(workspaceId),
          userId: BigInt(userId),
        },
      },
      include: { workspace: true },
    });

    if (!membership) {
      throw new NotFoundException('Workspace not found');
    }

    return this.serialize(membership.workspace, membership.role);
  }

  async update(workspaceId: number, userId: number, name: string) {
    await this.requireRole(workspaceId, userId, ['owner', 'admin']);

    const workspace = await this.prisma.workspace.update({
      where: { id: BigInt(workspaceId) },
      data: { name },
    });

    return this.serialize(workspace, 'owner');
  }

  async getMembers(workspaceId: number, userId: number) {
    await this.requireRole(workspaceId, userId, [
      'owner',
      'admin',
      'member',
      'viewer',
    ]);

    const members = await this.prisma.workspaceMember.findMany({
      where: { workspaceId: BigInt(workspaceId) },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    return members.map((m) => ({
      id: Number(m.id),
      userId: Number(m.user.id),
      name: m.user.name,
      email: m.user.email,
      role: m.role,
    }));
  }

  private async requireRole(
    workspaceId: number,
    userId: number,
    roles: string[],
  ) {
    const membership = await this.prisma.workspaceMember.findUnique({
      where: {
        workspaceId_userId: {
          workspaceId: BigInt(workspaceId),
          userId: BigInt(userId),
        },
      },
    });

    if (!membership || !roles.includes(membership.role)) {
      throw new ForbiddenException('Insufficient permissions');
    }

    return membership;
  }

  private serialize(workspace: any, role: string) {
    return {
      id: Number(workspace.id),
      name: workspace.name,
      slug: workspace.slug,
      role,
      createdAt: workspace.createdAt.toISOString(),
    };
  }

  private generateSlug(name: string): string {
    const base = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const suffix = Math.random().toString(36).substring(2, 8);
    return `${base}-${suffix}`;
  }
}
