import { PlayerRepo } from '../repos/player.repo';
import { FlattenedPlayer } from '../types/player';

export class PlayersService {
  constructor(private repo: PlayerRepo) {}

  async find(params?: any) {
    return this.repo.find(params?.query);
  }

  async get(id: string) {
    return this.repo.get(id);
  }

  async update(
    id: string,
    data: Partial<FlattenedPlayer>,
    cmsUserId: number,
    reason: string
  ) {
    return await this.repo.update(id, data, cmsUserId, reason);
  }

  async count(params?: any) {
    return await this.repo.count(params?.query);
  }
}