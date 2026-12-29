import { Injectable } from '@nestjs/common';
import { PrismaService } from '@infrastructure/database/prisma.service';
import { User } from '@prisma/client';

export interface UpdateUserData {
  name?: string;
  avatarUrl?: string | null;
}

export interface CreateUserData {
  email: string;
  password: string;
  name?: string;
  emailConfirmationToken?: string;
  emailConfirmationExpires?: Date;
  emailConfirmed?: boolean;
}

export interface ConfirmEmailData {
  emailConfirmed: boolean;
  emailConfirmationToken: null;
  emailConfirmationExpires: null;
}

@Injectable()
export class UsersRepository {
  constructor(private prisma: PrismaService) {}

  async create(data: CreateUserData): Promise<User> {
    return this.prisma.user.create({
      data,
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findByEmailConfirmationToken(token: string): Promise<User | null> {
    return this.prisma.user.findFirst({
      where: {
        emailConfirmationToken: token,
        emailConfirmationExpires: {
          gt: new Date(),
        },
      },
    });
  }

  async findAll(): Promise<User[]> {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async update(id: string, data: UpdateUserData): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  async confirmEmail(id: string): Promise<User> {
    return this.prisma.user.update({
      where: { id },
      data: {
        emailConfirmed: true,
        emailConfirmationToken: null,
        emailConfirmationExpires: null,
      },
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({
      where: { id },
    });
  }

  async exists(id: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });
    return !!user;
  }

  async emailExists(email: string): Promise<boolean> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });
    return !!user;
  }
}
