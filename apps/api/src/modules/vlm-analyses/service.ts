import { MastraError } from '@mastra/core/error';
import { RequestContext } from '@mastra/core/request-context';
import { MDocument } from '@mastra/rag';
import prisma from '@onlyjs/db';
import { FileLibraryAssetType } from '@onlyjs/db/client';
import { PrismaClientKnownRequestError } from '@onlyjs/db/client/runtime/library';
import { getStoragePath, KVStoreService } from '../../core';
import { mastra } from '../../mastra';
import { vlmEmbedder } from '../../mastra/embedders/vlm-embedder';
import { vlmAnalysisOutputSchema } from '../../mastra/schemas/vlm-analysis-output';
import {
  BadGatewayException,
  BadRequestException,
  NotFoundException,
  ServiceUnavailableException,
  TooManyRequestsException,
  UnprocessableEntityException,
} from '../../utils';
import { PaginationService } from '../../utils/pagination';
import { FILE_LIBRARY_ASSET_TYPE_RULES, FileLibraryAssetsService } from '../file-library-assets';
import { VLM_ANALYSIS_KV_NAMESPACE, VLM_ANALYSIS_KV_TTL } from './constants';
import type {
  VlmAnalysisCreatePayload,
  VlmAnalysisIndexQuery,
  VlmAnalysisMessageCreatePayload,
  VlmAnalysisOutput,
} from './types';

// Model bozuk JSON yazarsa analiz en fazla bu kadar denenir
const MAX_ANALYSIS_ATTEMPTS = 2;

// Analiz metni, uzun yazılarda da isabetli arama için üst üste binen parçalara bölünür (karakter)
const CHUNK_OPTIONS = { strategy: 'recursive', maxSize: 500, overlap: 50 } as const;

const DEFAULT_PROMPTS = {
  tr: 'Bu fotoğrafı detaylı şekilde analiz et.',
  en: 'Analyze this photo in detail.',
} as const;

const vlmAnalysisInclude = {
  imageAsset: {
    select: {
      uuid: true,
      path: true,
    },
  },
  _count: {
    select: {
      chunks: true,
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

  // Model ara sıra bozuk JSON yazar; bu durumda analiz baştan tekrar denenir
  private static isInvalidJsonError(error: unknown) {
    return (
      error instanceof MastraError && error.id === 'STRUCTURED_OUTPUT_SCHEMA_VALIDATION_FAILED'
    );
  }

  // Model hatası, arayüzün dile göre mesaj seçebilmesi için uygun HTTP durum koduna çevrilir
  private static handleAgentError(error: unknown, blocked: boolean, message: string): never {
    // Giriş filtresi soruyu engelledi
    if (blocked) {
      throw new BadRequestException('Soru güvenlik filtresine takıldı');
    }

    console.error('Error in VlmAnalysesService (agent):', error);

    const agentError = error as { statusCode?: number; isRetryable?: boolean } | undefined;

    // Model sağlayıcısının istek sınırı doldu
    if (agentError?.statusCode === 429) {
      throw new TooManyRequestsException('Model istek sınırı doldu');
    }

    // Model sağlayıcısına geçici olarak ulaşılamıyor
    if (agentError?.isRetryable) {
      throw new ServiceUnavailableException('Model servisine şu anda ulaşılamıyor');
    }

    throw new BadGatewayException(message);
  }

  // Aynı kullanıcı, fotoğraf, soru, dil ve model için aynı anahtar üretilir
  private static getCacheKey(
    image: Uint8Array,
    prompt: string | undefined,
    language: string,
    userId: string,
  ) {
    const hash = new Bun.CryptoHasher('sha256')
      .update(image)
      .update(JSON.stringify([prompt, language, process.env.VLM_MODEL]))
      .digest('hex');

    return `${userId}:${hash}`;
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
          include: vlmAnalysisInclude,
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
        include: vlmAnalysisInclude,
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

      // Aynı fotoğraf aynı soruyla daha önce analiz edildiyse modele gitmeden kayıtlı sonuç döner
      const image = new Uint8Array(await file.arrayBuffer());
      const cacheKey = this.getCacheKey(image, data.prompt, language, userId);
      const cachedUuid = await KVStoreService.get<string>(cacheKey, VLM_ANALYSIS_KV_NAMESPACE);
      const cachedAnalysis =
        cachedUuid &&
        (await prisma.vlmAnalysis.findFirst({
          where: { uuid: cachedUuid, createdById: userId, deletedAt: null },
        }));

      if (cachedAnalysis) {
        return {
          uuid: cachedAnalysis.uuid,
          stream: new Blob([`${JSON.stringify(cachedAnalysis.output)}\n`]).stream(),
        };
      }

      // Görseli boilerplate'in dosya modülüyle kaydet
      const imageAsset = await FileLibraryAssetsService.store({
        file,
        type: FileLibraryAssetType.VLM_IMAGE,
      });

      // VLM agent ile analiz et; JSON yanıt parça parça akış olarak döner
      const uuid = crypto.randomUUID();
      const agent = mastra.getAgent('vlmAgent');

      // Yanıt dili ve kullanıcı agent'a requestContext ile iletilir
      const requestContext = new RequestContext();
      requestContext.set('language', language);
      requestContext.set('userId', userId);

      // Soru yazılmadıysa cevap alanı istenmez, yalnızca genel analiz yapılır
      const schema = data.prompt
        ? vlmAnalysisOutputSchema
        : vlmAnalysisOutputSchema.omit({ answer: true });

      // Analizi başlatır ve ilk kısmi sonucu bekler; model hiç sonuç üretmeden biterse "done" döner
      const startAnalysis = async () => {
        const output = await agent.stream(
          [
            {
              role: 'user',
              content: [
                { type: 'image', image, mediaType: file.type },
                { type: 'text', text: prompt },
              ],
            },
          ],
          {
            requestContext,
            structuredOutput: { schema, jsonPromptInjection: 'system' },
            modelSettings: { temperature: 0 },
          },
        );
        const partials = output.objectStream[Symbol.asyncIterator]();

        return { output, partials, first: await partials.next() };
      };

      let attempt = 1;
      let analysis = await startAnalysis();

      while (
        analysis.first.done &&
        this.isInvalidJsonError(analysis.output.error) &&
        attempt < MAX_ANALYSIS_ATTEMPTS
      ) {
        attempt++;
        analysis = await startAnalysis();
      }

      // Analiz hiç sonuç üretmeden başarısız olduysa akış açılmadan HTTP hatası döner
      if (analysis.first.done) {
        await FileLibraryAssetsService.destroy(imageAsset.uuid);
        this.handleAgentError(
          analysis.output.error,
          !!analysis.output.tripwire,
          'Görsel analiz edilemedi',
        );
      }

      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          try {
            while (true) {
              // Her satır, o ana kadar oluşmuş kısmi JSON nesnesidir (NDJSON)
              for (let next = analysis.first; !next.done; next = await analysis.partials.next()) {
                controller.enqueue(encoder.encode(`${JSON.stringify(next.value)}\n`));
              }

              if (
                !VlmAnalysesService.isInvalidJsonError(analysis.output.error) ||
                attempt >= MAX_ANALYSIS_ATTEMPTS
              ) {
                break;
              }

              attempt++;
              analysis = await startAnalysis();
            }

            const { output } = analysis;

            if (output.error) {
              throw output.error;
            }

            // Soru yazılmadıysa answer alanı gelmez
            const object = (await output.object) as VlmAnalysisOutput;
            const response = await output.response;
            const toolCalls = await output.toolCalls;

            // Akış bitince analiz kaydedilir
            await prisma.vlmAnalysis.create({
              data: {
                uuid,
                prompt,
                // Soru sorulduysa cevabı, yoksa özeti listede gösterilir
                result: object.answer || object.summary,
                output: object,
                model: response?.modelId ?? 'unknown',
                imageAssetId: imageAsset.id,
                createdById: userId,
              },
            });

            controller.close();

            // Geçmiş analizlere bakılarak verilen cevap zamanla değişebileceği için önbelleğe alınmaz
            if (toolCalls.length === 0) {
              KVStoreService.set(cacheKey, uuid, {
                namespace: VLM_ANALYSIS_KV_NAMESPACE,
                ttl: VLM_ANALYSIS_KV_TTL,
              }).catch((error) =>
                console.error('Error in VlmAnalysesService.store (cache):', error),
              );
            }

            // Yeni analiz arka planda parçalara bölünüp vektöre çevrilir
            VlmAnalysesService.embedMissing().catch((error) =>
              console.error('Error in VlmAnalysesService.embedMissing:', error),
            );
          } catch (error) {
            console.error('Error in VlmAnalysesService.store (agent):', error);
            // Analiz başarısızsa yüklenen görseli geri al
            await FileLibraryAssetsService.destroy(imageAsset.uuid);
            controller.error(new BadGatewayException('Görsel analiz edilemedi'));
          }
        },
      });

      return { uuid, stream };
    } catch (error) {
      throw this.handlePrismaError(error, 'create');
    }
  }

  static async destroy(uuid: string, userId: string) {
    try {
      const vlmAnalysis = await this.show(uuid, userId);

      const memory = await mastra.getAgent('vlmChatAgent').getMemory();
      if (await memory?.getThreadById({ threadId: uuid })) {
        await memory?.deleteThread(uuid);
      }

      // Fotoğraf silinince analiz ve arama parçaları da silinir (cascade)
      await FileLibraryAssetsService.destroy(vlmAnalysis.imageAsset.uuid);

      return vlmAnalysis;
    } catch (error) {
      throw this.handlePrismaError(error, 'delete');
    }
  }

  // Sohbetin hafızadaki bütün mesajlarını getirir; sohbetin id'si analizin uuid'sidir
  private static async recallMessages(uuid: string, userId: string) {
    const memory = await mastra.getAgent('vlmChatAgent').getMemory();
    const thread = await memory?.getThreadById({ threadId: uuid });

    if (!memory || !thread) {
      return [];
    }

    const { messages } = await memory.recall({
      threadId: uuid,
      resourceId: userId,
      perPage: false,
    });

    return messages;
  }

  // Cevap alınamadığında bu istekte hafızaya kaydedilen mesajlar silinir; tekrar denenen soru iki kez görünmez
  private static async deleteNewMessages(uuid: string, userId: string, previousIds: Set<string>) {
    const messageIds = (await this.recallMessages(uuid, userId))
      .map((message) => message.id)
      .filter((id) => !previousIds.has(id));

    if (messageIds.length > 0) {
      const memory = await mastra.getAgent('vlmChatAgent').getMemory();
      await memory?.deleteMessages(messageIds);
    }
  }

  // Analizin sohbet mesajlarını getirir
  static async messages(uuid: string, userId: string) {
    try {
      // Analiz kullanıcıya ait değilse 404 döner
      await this.show(uuid, userId);

      const messages = await this.recallMessages(uuid, userId);

      return messages.filter((message) => message.role === 'user' || message.role === 'assistant');
    } catch (error) {
      throw this.handlePrismaError(error, 'find');
    }
  }

  static async storeMessage(uuid: string, data: VlmAnalysisMessageCreatePayload, userId: string) {
    try {
      // Analiz kullanıcıya ait değilse 404 döner
      const vlmAnalysis = await this.show(uuid, userId);
      const language = data.language ?? 'tr';

      const agent = mastra.getAgent('vlmChatAgent');

      // Yanıt dili ve kullanıcı agent'a requestContext ile iletilir
      const requestContext = new RequestContext();
      requestContext.set('language', language);
      requestContext.set('userId', userId);

      const image = Bun.file(getStoragePath(vlmAnalysis.imageAsset.path));
      const previousIds = new Set(
        (await this.recallMessages(uuid, userId)).map((message) => message.id),
      );

      // Görsel ve ilk analiz her soruda bağlam olarak verilir; hafızaya yalnızca soru ve cevap kaydedilir
      const output = await agent.stream(data.message, {
        requestContext,
        memory: { thread: uuid, resource: userId },
        context: [
          {
            role: 'user',
            content: [
              { type: 'image', image: await image.bytes(), mediaType: image.type },
              {
                type: 'text',
                text: `Görselin analizi: ${JSON.stringify(vlmAnalysis.output ?? vlmAnalysis.result)}`,
              },
            ],
          },
        ],
        modelSettings: { temperature: 0 },
      });

      // Cevap metni parçaları; araç çağrısından sonra gelen metin bir satır boşlukla ayrılır
      const answer = async function* () {
        let afterTool = false;
        let started = false;

        for await (const chunk of output.fullStream) {
          if (chunk.type === 'tool-result') {
            afterTool = true;
          }

          if (chunk.type === 'text-delta') {
            yield `${afterTool && started ? '\n\n' : ''}${chunk.payload.text}`;
            afterTool = false;
            started = true;
          }
        }
      };

      // İlk metin parçası beklenir; model hiç cevap üretmeden biterse akış açılmadan HTTP hatası döner
      const chunks = answer();
      const first = await chunks.next();

      if (first.done) {
        await this.deleteNewMessages(uuid, userId, previousIds);
        this.handleAgentError(output.error, !!output.tripwire, 'Cevap oluşturulamadı');
      }

      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          try {
            // Cevap metni parça parça akar
            for (let next: IteratorResult<string> = first; !next.done; next = await chunks.next()) {
              controller.enqueue(encoder.encode(next.value));
            }

            if (output.error) {
              throw output.error;
            }

            controller.close();
          } catch (error) {
            console.error('Error in VlmAnalysesService.storeMessage (agent):', error);
            await VlmAnalysesService.deleteNewMessages(uuid, userId, previousIds);
            controller.error(new BadGatewayException('Cevap oluşturulamadı'));
          }
        },
      });

      return stream;
    } catch (error) {
      throw this.handlePrismaError(error, 'create');
    }
  }

  // Arka planda yapılamayan arama hazırlığını tek bir analiz için tekrar dener
  static async embed(uuid: string, userId: string) {
    // Analiz kullanıcıya ait değilse 404 döner
    await this.show(uuid, userId);

    try {
      await this.embedMissing(uuid);
    } catch (error) {
      this.handleAgentError(error, false, 'Arama hazırlığı yapılamadı');
    }
  }

  // Parçaları oluşturulmamış analizleri 50'şerlik gruplarla parçalara böler ve vektöre çevirir; uuid verilirse yalnızca o analizi işler
  static async embedMissing(uuid: string | null = null) {
    let count = 0;

    while (true) {
      // Özet ve görseldeki yazı birlikte aranır; eski analizlerde yapılandırılmış çıktı yoktur, düz metin sonuç kullanılır
      const vlmAnalyses = await prisma.$queryRaw<{ id: number; text: string }[]>`
        SELECT "id", "text"
        FROM (
          SELECT
            "id",
            CONCAT_WS(
              E'\\n\\n',
              COALESCE(NULLIF("output"->>'summary', ''), "result"),
              NULLIF("output"->>'visibleText', '')
            ) AS "text"
          FROM "vlm_analyses"
          WHERE "deleted_at" IS NULL AND (${uuid}::text IS NULL OR "uuid" = ${uuid}) AND NOT EXISTS (
            SELECT 1 FROM "vlm_analysis_chunks" WHERE "vlm_analysis_id" = "vlm_analyses"."id"
          )
        ) AS "pending"
        WHERE "text" ~ '[^[:space:]]'
        ORDER BY "id"
        LIMIT 50
      `;

      if (vlmAnalyses.length === 0) {
        return count;
      }

      const chunks = (
        await Promise.all(
          vlmAnalyses.map(async (vlmAnalysis) => {
            const documents = await MDocument.fromText(vlmAnalysis.text).chunk(CHUNK_OPTIONS);

            return documents.map((document, position) => ({
              vlmAnalysisId: vlmAnalysis.id,
              position,
              content: document.text,
            }));
          }),
        )
      ).flat();

      const { embeddings } = await vlmEmbedder.doEmbed({
        values: chunks.map((chunk) => chunk.content),
      });

      // Aynı analiz aynı anda iki kez işlenirse parçalar tekrar kaydedilmez
      await prisma.$transaction(
        chunks.map(
          (chunk, index) => prisma.$executeRaw`
            INSERT INTO "vlm_analysis_chunks" ("vlm_analysis_id", "position", "content", "embedding")
            VALUES (
              ${chunk.vlmAnalysisId},
              ${chunk.position},
              ${chunk.content},
              ${JSON.stringify(embeddings[index])}::vector
            )
            ON CONFLICT ("vlm_analysis_id", "position") DO NOTHING
          `,
        ),
      );

      count += vlmAnalyses.length;
    }
  }
}
