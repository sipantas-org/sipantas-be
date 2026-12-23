import { plainToInstance } from 'class-transformer';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { Disaster } from '../../../generated/prisma/client.js';
import { QueryDisasterDto } from '../dto/query-disaster.dto.js';
import { DisasterResponseDto } from '../dto/response-disaster.dto.js';
import { findPage } from '../../../common/utils/pagination.util.js';
import { buildPrismaWhere } from '../../../common/utils/filter-data.util.js';
import { parseMonthRange } from '../../../common/utils/date.util.js';

const withAreaNames = {
  province: { select: { name: true } },
  regency: { select: { name: true } },
} satisfies Prisma.DisasterInclude;

@Injectable()
export class DisasterRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.DisasterUncheckedCreateInput): Promise<Disaster> {
    return this.prisma.disaster.create({
      data,
    });
  }

  async findAll(query: QueryDisasterDto) {
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 10);
    const skip = (page - 1) * limit;

    const { search, disasterDate, ...filterQuery } = query;

    const where = buildPrismaWhere<
      typeof filterQuery,
      Prisma.DisasterWhereInput
    >(filterQuery, {
      containsFields: ['disasterCode', 'disasterName', 'disasterCategory'],
    });

    if (disasterDate) {
      const { startDate, nextMonthStartDate } = parseMonthRange(disasterDate);
      where.disasterDate = {
        gte: startDate,
        lt: nextMonthStartDate,
      };
    }

    if (search) {
      where.OR = [
        { disasterCode: { contains: search, mode: 'insensitive' } },
        { disasterName: { contains: search, mode: 'insensitive' } },
      ];
    }

    const sortBy = query.sortBy ?? 'createdAt';
    const sortOrder = query.sortOrder ?? 'desc';
    const select = {
      disasterId: true,
      disasterCode: true,
      disasterName: true,
      disasterCategory: true,
      description: true,
      disasterStatus: true,
      disasterDate: true,
      provinceId: true,
      regencyId: true,
      ...withAreaNames,
      createdAt: true,
      updatedAt: true,
    } as const;

    const result = await findPage(this.prisma.disaster, {
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: select,
    });

    return {
      data: result.data.map((item) =>
        plainToInstance(DisasterResponseDto, item, {
          excludeExtraneousValues: true,
        }),
      ),
      pagination: result.pagination,
    };
  }

  async findById(disasterId: number) {
    const data = await this.prisma.disaster.findUnique({
      where: { disasterId },
      omit: {
        provinceId: true,
        regencyId: true,
      },
      include: {
        regency: true,
        province: true,
      },
    });

    const formattedData = plainToInstance(DisasterResponseDto, data, {
      excludeExtraneousValues: true,
    });

    return formattedData;
  }

  /** Jumlah bencana dengan disasterDate di rentang [startDate, endDate). */
  async countByDateRange(startDate: Date, endDate: Date): Promise<number> {
    return this.prisma.disaster.count({
      where: { disasterDate: { gte: startDate, lt: endDate } },
    });
  }

  async update(
    disasterId: number,
    data: Prisma.DisasterUncheckedUpdateInput,
  ): Promise<Disaster> {
    return this.prisma.disaster.update({
      where: { disasterId },
      data,
    });
  }

  async delete(disasterId: number): Promise<Disaster> {
    return this.prisma.disaster.delete({
      where: { disasterId },
    });
  }
}
