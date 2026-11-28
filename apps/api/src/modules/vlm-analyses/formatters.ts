import type { VlmAnalysis } from '@onlyjs/db/client';
import { BaseFormatter } from '../../utils/base-formatter';
import { vlmAnalysisResponseDto } from './dtos';
import type { VlmAnalysisShowResponse } from './types';

export abstract class VlmAnalysisFormatter {
  static response(data: VlmAnalysis & { imageAsset: { uuid: string; path: string } }) {
    const convertedData = BaseFormatter.convertData<VlmAnalysisShowResponse>(
      {
        ...data,
        image: {
          uuid: data.imageAsset.uuid,
          path: data.imageAsset.path,
        },
      },
      vlmAnalysisResponseDto,
    );
    return convertedData;
  }
}
