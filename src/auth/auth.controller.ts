import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';


@Controller('auth')
export class AuthController {
    constructor(private authSerive: AuthService){}

    @Post('register')
    register(@Body() registerDto: RegisterDto){
        return this.authSerive.register(
            registerDto.name,
            registerDto.email,
            registerDto.password,
            registerDto.role,
        );
    }

    @Post('login')
    login(@Body() loginDto: LoginDto){
        return this.authSerive.login(
            loginDto.email,
            loginDto.password
        )
    }
}
