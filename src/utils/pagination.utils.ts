import type { Pagination } from '../Validators/common-validation-schema';

export type { Pagination };

export type PageMeta = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export function paginationArgs({ page, limit }: Pagination): { skip: number; take: number } {
    return { skip: (page - 1) * limit, take: limit };
}

export function paginationMeta(total: number, { page, limit }: Pagination): PageMeta {
    return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}