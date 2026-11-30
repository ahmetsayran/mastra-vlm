import { RequestContext } from '@mastra/core/request-context';
import prisma from '@onlyjs/db';
import { FileLibraryAssetType } from '@onlyjs/db/client';
import { PrismaClientKnownRequestError } from '@onlyjs/db/client/runtime/library';
import { mastra } from '../../mastra';
import { BadGatewayException, NotFoundException, UnprocessableEntityException } from '../../utils';
import { PaginationService } from '../../utils/pagination';
import { FILE_LIBRARY_ASSET_TYPE_RULES, FileLibraryAssetsService } from '../file-library-assets';
import type { VlmAnalysisCreatePayload, VlmAnalysisIndexQuery } from './types';

const DEFAULT_PROMPTS = {
  tr: 'Bu fotoğrafı detaylı şekilde analiz et.',
  en: 'Analyze this photo in detail.',
} as const;

const imageAssetSelect = {
  imageAsset: {
    select: {
      uuid: true,
      path: true,
    },
  },
} as const;

export abstract class VlmAnalysesService {
  private static handlePrismaError(
    error: unknown,
    context: 'find' | 'create' | 'update' | 'delete',
  ) {
    if (error instanceof PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        throw new NotFoundException('Analiz bulunamadı');
      }
    }
    console.error(`Error in VlmAnalysesService.${context}:`, error);
    throw error;
  }

  static async index(query: VlmAnalysisIndexQuery, userId: string) {
    try {
      const { skip, perPage } = PaginationService.getPaginationParams(query);

      const where = { createdById: userId, deletedAt: null };

      const [data, total] = await Promise.all([
        prisma.vlmAnalysis.findMany({
          where,
          skip,
          take: perPage,
          orderBy: { createdAt: 'desc' },
          include: imageAssetSelect,
        }),
        prisma.vlmAnalysis.count({ where }),
      ]);

      return { data, total };
    } catch (error) {
      throw this.handlePrismaError(error, 'find');
    }
  }

  static async show(uuid: string, userId: string) {
    try {
      const vlmAnalysis = await prisma.vlmAnalysis.findFirst({
        where: { uuid, createdById: userId, deletedAt: null },
        include: imageAssetSelect,
      });

      if (!vlmAnalysis) {
        throw new NotFoundException('Analiz bulunamadı');
      }

      return vlmAnalysis;
    } catch (error) {
      throw this.handlePrismaError(error, 'find');
    }
  }

  static async store(data: VlmAnalysisCreatePayload, userId: string) {
    try {
      const { file } = data;
      const language = data.language ?? 'tr';
      const prompt = data.prompt ?? DEFAULT_PROMPTS[language];

      // Dosya modülüne göndermeden önce doğrula (geçersiz dosya 422 dönsün)
      const { allowedMimeTypes, maxSize } =
        FILE_LIBRARY_ASSET_TYPE_RULES[FileLibraryAssetType.VLM_IMAGE].validationRules;

      if (!allowedMimeTypes.includes(file.type)) {
        throw new UnprocessableEntityException(`Desteklenmeyen dosya türü: ${file.type}`);
      }

      if (file.size > maxSize) {
        throw new UnprocessableEntityException('Dosya boyutu 10MB sınırını aşıyor');
      }

      // Görseli boilerplate'in dosya modülüyle kaydet
      const imageAsset = await FileLibraryAssetsService.store({
        file,
        type: FileLibraryAssetType.VLM_IMAGE,
      });

      // VLM agent ile analiz et
      let result: string;
      let model: string;

      try {
        const agent = mastra.getAgent('vlmAgent');

        // Yanıt dili agent'a requestContext ile iletilir
        const requestContext = new RequestContext();
        requestContext.set('language', language);

        const response = await agent.generate(
          [
            {
              role: 'user',
              content: [
                {
                  type: 'image',
                  image: new Uint8Array(await file.arrayBuffer()),
                  mimeType: file.type,
                },
                { type: 'text', text: prompt },
              ],
            },
          ],
          { requestContext },
        );

        result = response.text;
        model = response.response?.modelId ?? 'unknown';
      } catch (error) {
        console.error('Error in VlmAnalysesService.store (agent):', error);
        // Analiz başarısızsa yüklenen görseli geri al
        await FileLibraryAssetsService.destroy(imageAsset.uuid);
        throw new BadGatewayException('Görsel analiz edilemedi');
      }

      return await prisma.vlmAnalysis.create({
        data: {
          prompt,
          result,
          model,
          imageAssetId: imageAsset.id,
          createdById: userId,
        },
        include: imageAssetSelect,
      });
    } catch (error) {
      throw this.handlePrismaError(error, 'create');
    }
  }
}
