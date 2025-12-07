import {
  copyTileApiEatingPlanCopyPost,
  moveTileApiEatingPlanMovePost,
  swapTilesApiEatingPlanSwapPost,
} from '../../../../api/gen/sdk.gen';
import type {
  CopyTileRequest,
  EatingPlanEntry,
  MoveTileRequest,
  SwapTilesRequest,
} from '../../../../api/gen/types.gen';

export const moveTile = async (payload: MoveTileRequest): Promise<EatingPlanEntry[]> => {
  const { data } = await moveTileApiEatingPlanMovePost({
    body: payload,
    throwOnError: true,
  });
  return data ?? [];
};

export const swapTiles = async (
  payload: SwapTilesRequest,
): Promise<{ a: EatingPlanEntry[]; b: EatingPlanEntry[] }> => {
  const { data } = await swapTilesApiEatingPlanSwapPost({
    body: payload,
    throwOnError: true,
  });
  const record = (data ?? {}) as Record<string, EatingPlanEntry[]>;
  return {
    a: record.a ?? [],
    b: record.b ?? [],
  };
};

export const copyTile = async (payload: CopyTileRequest): Promise<EatingPlanEntry[]> => {
  const { data } = await copyTileApiEatingPlanCopyPost({
    body: payload,
    throwOnError: true,
  });
  return data ?? [];
};
