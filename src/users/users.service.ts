import { Injectable } from '@nestjs/common';
import type { Model } from 'mongoose'
import { User } from './schemas/user.schema.js'
import { InjectModel } from '@nestjs/mongoose';
import { Role } from './enums/role.enum.js';

@Injectable()
export class UsersService {
    constructor(
        @InjectModel(User.name)
        private readonly userModel: Model<User>,
    ) { }

    async findByEmail(email: string) {
        return this.userModel.findOne({ email }).select('+password').exec()
    }

    async create(userData: { name: string, email: string, password: string, role: Role }) {
        const user = new this.userModel(userData)
        return user.save()
    }
    
    async findById(id: string) {
        return this.userModel.findById(id).exec();
    }
}
