import { FlattenedPlayer } from '../types/player';

export interface PlayerRepo {
  find(query?: any): Promise<FlattenedPlayer[]>;
  get(id: string): Promise<FlattenedPlayer>;
  update(
    id: string,
    data: Partial<FlattenedPlayer>,
    cmsUserId: number,
    reason: string
  ): Promise<FlattenedPlayer>;
  count(query?: any): Promise<number>;
}