import type { MastraDBMessage } from '@mastra/core/agent/message-list';
import type { VlmAnalysis } from '@onlyjs/db/client';
import { BaseFormatter } from '../../utils/base-formatter';
import { vlmAnalysisMessageResponseDto, vlmAnalysisResponseDto } from './dtos';
import type { VlmAnalysisMessageResponse, VlmAnalysisShowResponse } from './types';

export abstract class VlmAnalysisFormatter {
  static response(
    data: VlmAnalysis & {
      imageAsset: { uuid: string; path: string };
      _count: { chunks: number };
    },
  ) {
    const convertedData = BaseFormatter.convertData<VlmAnalysisShowResponse>(
      {
        ...data,
        image: {
          uuid: data.imageAsset.uuid,
          path: data.imageAsset.path,
        },
        isSearchable: data._count.chunks > 0,
      },
      vlmAnalysisResponseDto,
    );
    return convertedData;
  }

  // Sohbet mesajının yalnızca metin kısımları gösterilir (araç çağrıları atlanır)
  static message(data: MastraDBMessage) {
    const convertedData = BaseFormatter.convertData<VlmAnalysisMessageResponse>(
      {
        ...data,
        // Araç çağrısından önceki ve sonraki metinler, akıştaki gibi bir satır boşlukla ayrılır
        content: data.content.parts
          .flatMap((part) => (part.type === 'text' && part.text.trim() ? [part.text.trim()] : []))
          .join('\n\n'),
      },
      vlmAnalysisMessageResponseDto,
    );
    return convertedData;
  }
}
