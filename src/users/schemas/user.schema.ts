import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import type { HydratedDocument } from "mongoose";
import { Role } from '../enums/role.enum.js'

export type UserDocument = HydratedDocument<User>;

@Schema({timestamps: true})
export class User{
    @Prop({required: true, trim: true})
    name: string;

    @Prop({
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    })
    email: string

    @Prop({required: true, select: false})
    password: string;

    @Prop({type: String, enum: Role, required: true,})
    role : Role
}

export const UserSchema = SchemaFactory.createForClass(User)