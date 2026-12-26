import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type ClassDocument = HydratedDocument<Classroom>

@Schema({ timestamps: true })

export class Classroom {
    @Prop({ required: true, trim: true })
    name: string;

    @Prop({ trim: true, default: '' })
    description: string

    @Prop({ required: true, unique: true, uppercase: true })
    code: string

    @Prop({
        type: Types.ObjectId,
        ref: 'User',
        required: true,
    })
    formateur: Types.ObjectId;

    //appr in class
    @Prop({
        type: [{ type: Types.ObjectId, ref: 'User' }],
        default: [],
    })
    members: Types.ObjectId[];
}

export const ClassroomSchema = SchemaFactory.createForClass(Classroom)