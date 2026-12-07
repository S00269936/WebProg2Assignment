import { Schema, model } from 'mongoose';
import { z } from 'zod';

export interface IAdmin {
  name: string;
  email: string;
  passwordHash: string;
}

const adminSchema = new Schema<IAdmin>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false } //passwordHash is not selected so won't be returned in queries
});

export const registerZSchema = z.object({
  name: z.string().trim().min(1),
  email: z.email(),
  password: z.string().min(6)
});

export const loginZSchema = z.object({
  email: z.email(),
  password: z.string().min(6)
});

export const AdminModel = model<IAdmin>('Admin', adminSchema);