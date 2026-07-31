import { Injectable } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from './entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FindAllUsersService } from './services/findAllUsers.service';
import { FilterUsersDto } from './dto/filter-users.dto';
import { UsersResponse } from './interfaces/users-response.interface';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User) private readonly userRepository: Repository<User>,
    private readonly findAllUsersService: FindAllUsersService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const { password, ...rest } = createUserDto;
    const user = this.userRepository.create({
      ...rest,
      password: password ? await bcrypt.hash(password, 12) : null,
    });
    return this.userRepository.save(user);
  }

  async findAll(filters: FilterUsersDto): Promise<UsersResponse> {
    return this.findAllUsersService.findAll(filters, this.userRepository);
  }

  async findOne(id: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { id },
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .andWhere('user.deletedAt IS NULL')
      .getOne();
  }

  async findByProvider(
    provider: 'google' | 'github',
    providerId: string,
  ): Promise<User | null> {
    return this.userRepository.findOne({
      where:
        provider === 'google'
          ? { googleId: providerId }
          : { githubId: providerId },
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User | null> {
    const { password, ...rest } = updateUserDto;

    const updateData: Record<string, unknown> = { ...rest };

    if (password !== undefined) {
      updateData.password = password ? await bcrypt.hash(password, 12) : null;
    }

    await this.userRepository.update(id, updateData);
    return this.findOne(id);
  }

  async updateLoginAttempts(
    id: string,
    failedLoginAttempts: number,
    lockedUntil: Date | null,
  ): Promise<void> {
    await this.userRepository.update(id, {
      failedLoginAttempts,
      lockedUntil,
    });
  }

  async remove(id: string): Promise<void> {
    await this.userRepository.softDelete(id);
  }
}
