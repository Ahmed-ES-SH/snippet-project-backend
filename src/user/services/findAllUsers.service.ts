import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { FilterUsersDto } from '../dto/filter-users.dto';
import { User } from '../entities/user.entity';
import { UsersResponse } from '../interfaces/users-response.interface';

@Injectable()
export class FindAllUsersService {
  async findAll(
    filter: FilterUsersDto,
    userRepository: Repository<User>,
  ): Promise<UsersResponse> {
    const {
      page,
      limit,
      search,
      email,
      isActive,
      emailVerified,
      createdFrom,
      createdTo,
      sortBy,
      sortOrder,
    } = filter;

    const query = userRepository.createQueryBuilder('user');

    query.andWhere('user.deletedAt IS NULL');

    if (search) {
      query.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search)',
        {
          search: `%${search}%`,
        },
      );
    }

    if (email) {
      query.andWhere('user.email ILIKE :email', {
        email: `%${email}%`,
      });
    }

    if (isActive !== undefined) {
      query.andWhere('user.isActive = :isActive', { isActive });
    }

    if (emailVerified !== undefined) {
      query.andWhere('user.emailVerified = :emailVerified', {
        emailVerified,
      });
    }

    if (createdFrom) {
      query.andWhere('user.createdAt >= :createdFrom', {
        createdFrom,
      });
    }

    if (createdTo) {
      query.andWhere('user.createdAt <= :createdTo', {
        createdTo,
      });
    }

    query
      .orderBy(`user.${sortBy}`, sortOrder)
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await query.getManyAndCount();

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
