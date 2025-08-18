import { Request, Response } from 'express';
import { PlayersService } from '../services/players.service';
import { ChangelogService } from '../services/changelog.service';
import { ErrorHandler } from '../../../shared';
import { AuthenticatedRequest } from '../../../shared/types/auth';
import { PlayerUpdate, PlayerQuery, ChangelogQuery } from '../index';

export class PlayersController {
  constructor(
    private service: PlayersService,
    private changelogService: ChangelogService
  ) {}

  async list(req: Request<{}, {}, {}, PlayerQuery>, res: Response) {
    try {
      // req.query is now properly typed and validated
      const { limit = 10, skip = 0, searchUsername, searchDisplayName, searchUuid, searchEmail, sort } = req.query;
      
      // Build query with validated parameters
      const query: any = {
        $limit: limit,
        $skip: skip
      };
      
      // Add search parameters
      if (searchUsername) query.searchUsername = searchUsername;
      if (searchDisplayName) query.searchDisplayName = searchDisplayName;
      if (searchUuid) query.searchUuid = searchUuid;
      if (searchEmail) query.searchEmail = searchEmail;
      
      // Handle sort parameter safely
      if (sort) {
        try {
          if (typeof sort === 'string') {
            const decodedSort = decodeURIComponent(sort);
            query.$sort = JSON.parse(decodedSort);
          } else {
            // sort is already an object from validateQuery middleware
            query.$sort = sort;
          }
        } catch (e) {
          console.warn('Invalid sort parameter:', sort, 'Error:', (e as Error).message);
        }
      }
      
      // Add all other validated query parameters
      const {
        username, email, lang_tag, location,
        chatRole, chatBanned, isBotUser, isPayingUser,
        statsGIR, statsWinRatio, statsLongestDrive, statsLongestPutt, 
        statsLongestChip, statsHoleInOneCount, statsTotalAttempted,
        statsSpeedKing, statsPuttMaster, statsPerfectRound, 
        statsSharpShooter, statsRecoveryMaster,
        earningsRanking, earningsCashEarned, earningsCoinsEarned,
        careerXP, careerLevel, careerLeague,
        mou, cashDeposit,
        avatarType, avatarIndex,
        walletCoins, walletBonusCash
      } = req.query;
      
      // Date range filters - access directly from req.query after middleware processing
      const createTimeFrom = req.query.createTimeFrom;
      const createTimeTo = req.query.createTimeTo;
      const updateTimeFrom = req.query.updateTimeFrom;
      const updateTimeTo = req.query.updateTimeTo;
      
      // Direct database columns
      if (username) query.username = username;
      if (email) query.email = email;
      if (lang_tag) query.lang_tag = lang_tag;
      if (location) query.location = location;
      
      // Metadata filters
      if (chatRole !== undefined) query.chatRole = Number(chatRole);
      if (chatBanned !== undefined) query.chatBanned = chatBanned;
      if (isBotUser !== undefined) query.isBotUser = isBotUser;
      if (isPayingUser !== undefined) query.isPayingUser = isPayingUser;
      
      // Stats filters - support both exact values and range objects
      if (statsGIR !== undefined) {
        if (typeof statsGIR === 'object' && statsGIR !== null) {
          query.statsGIR = statsGIR; // Range object
        } else {
          query.statsGIR = Number(statsGIR); // Exact value
        }
      }
      if (statsWinRatio !== undefined) {
        if (typeof statsWinRatio === 'object' && statsWinRatio !== null) {
          query.statsWinRatio = statsWinRatio; // Range object
        } else {
          query.statsWinRatio = Number(statsWinRatio); // Exact value
        }
      }
      if (statsLongestDrive !== undefined) query.statsLongestDrive = Number(statsLongestDrive);
      if (statsLongestPutt !== undefined) query.statsLongestPutt = Number(statsLongestPutt);
      if (statsLongestChip !== undefined) query.statsLongestChip = Number(statsLongestChip);
      if (statsHoleInOneCount !== undefined) query.statsHoleInOneCount = Number(statsHoleInOneCount);
      if (statsTotalAttempted !== undefined) query.statsTotalAttempted = Number(statsTotalAttempted);
      
      // Badge filters
      if (statsSpeedKing !== undefined) query.statsSpeedKing = Number(statsSpeedKing);
      if (statsPuttMaster !== undefined) query.statsPuttMaster = Number(statsPuttMaster);
      if (statsPerfectRound !== undefined) query.statsPerfectRound = Number(statsPerfectRound);
      if (statsSharpShooter !== undefined) query.statsSharpShooter = Number(statsSharpShooter);
      if (statsRecoveryMaster !== undefined) query.statsRecoveryMaster = Number(statsRecoveryMaster);
      
      // Earnings filters
      if (earningsRanking !== undefined) query.earningsRanking = Number(earningsRanking);
      if (earningsCashEarned !== undefined) query.earningsCashEarned = Number(earningsCashEarned);
      if (earningsCoinsEarned !== undefined) query.earningsCoinsEarned = Number(earningsCoinsEarned);
      
      // Career filters - support both exact values and range objects
      if (careerXP !== undefined) {
        if (typeof careerXP === 'object' && careerXP !== null) {
          query.careerXP = careerXP; // Range object
        } else {
          query.careerXP = Number(careerXP); // Exact value
        }
      }
      if (careerLevel !== undefined) {
        if (typeof careerLevel === 'object' && careerLevel !== null) {
          query.careerLevel = careerLevel; // Range object
        } else {
          query.careerLevel = Number(careerLevel); // Exact value
        }
      }
      if (careerLeague !== undefined) query.careerLeague = Number(careerLeague);
      
      // MOU filter - support both exact values and range objects
      if (req.query.mou !== undefined) {
        if (typeof req.query.mou === 'object' && req.query.mou !== null) {
          query.mou = req.query.mou; // Range object
        } else {
          query.mou = Number(req.query.mou); // Exact value
        }
      }
      
      // Cash Deposit filter - support both exact values and range objects
      if (req.query.cashDeposit !== undefined) {
        if (typeof req.query.cashDeposit === 'object' && req.query.cashDeposit !== null) {
          query.cashDeposit = req.query.cashDeposit; // Range object
        } else {
          query.cashDeposit = Number(req.query.cashDeposit); // Exact value
        }
      }
      
      // Avatar filters
      if (avatarType !== undefined) query.avatarType = Number(avatarType);
      if (avatarIndex !== undefined) query.avatarIndex = Number(avatarIndex);
      
      // Wallet filters
      if (walletCoins !== undefined) query.walletCoins = Number(walletCoins);
      if (walletBonusCash !== undefined) query.walletBonusCash = Number(walletBonusCash);
      
      // Date range filters - convert to UTC for consistent timezone handling
      if (createTimeFrom) {
        const fromDate = new Date(createTimeFrom);
        // Ensure the date is treated as UTC
        query.createTimeFrom = fromDate.toISOString();
        console.log(`Date filter - createTimeFrom: ${createTimeFrom} -> UTC: ${query.createTimeFrom}`);
      }
      if (createTimeTo) {
        const toDate = new Date(createTimeTo);
        // Ensure the date is treated as UTC
        query.createTimeTo = toDate.toISOString();
        console.log(`Date filter - createTimeTo: ${createTimeTo} -> UTC: ${query.createTimeTo}`);
      }
      if (updateTimeFrom) {
        const fromDate = new Date(updateTimeFrom);
        // Ensure the date is treated as UTC
        query.updateTimeFrom = fromDate.toISOString();
        console.log(`Date filter - updateTimeFrom: ${updateTimeFrom} -> UTC: ${query.updateTimeFrom}`);
      }
      if (updateTimeTo) {
        const toDate = new Date(updateTimeTo);
        // Ensure the date is treated as UTC
        query.updateTimeTo = toDate.toISOString();
        console.log(`Date filter - updateTimeTo: ${updateTimeTo} -> UTC: ${query.updateTimeTo}`);
      }

      const players = await this.service.find({ query });
      const total = await this.service.count({ query });

      res.status(200).json({
        success: true,
        data: {
          players,
          pagination: {
            page: Math.floor(query.$skip / query.$limit) + 1,
            limit: query.$limit,
            total,
            totalPages: Math.ceil(total / query.$limit)
          }
        }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async get(req: Request, res: Response) {
    try {
      const id = req.params.id;
      const player = await this.service.get(id);
      
      res.status(200).json({
        success: true,
        data: player
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async update(req: AuthenticatedRequest, res: Response) {
    try {
      const { id } = req.params;
      const { data, reason } = req.body as PlayerUpdate; // Now properly typed

      if (!reason?.trim()) {
        ErrorHandler.handleValidationError('Change reason is required');
      }
      
      const updatedPlayer = await this.service.update(id, data, req.user.id, reason);
      
      res.status(200).json({
        success: true,
        data: updatedPlayer,
        message: 'Player updated successfully'
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changelog history for a specific player
   */
  async getPlayerHistory(req: Request<{ id: string }, {}, {}, ChangelogQuery>, res: Response) {
    try {
      const { id } = req.params;
      const { limit = 50, skip = 0, from_date, to_date } = req.query;
      
      const result = await this.changelogService.getPlayerHistory(id, {
        limit,
        skip,
        from_date: from_date ? new Date(from_date) : undefined,
        to_date: to_date ? new Date(to_date) : undefined,
        sort: { field: 'modified_at', order: 'desc' }
      });

      res.status(200).json({
        success: true,
        data: {
          changes: result.changes,
          pagination: {
            page: Math.floor(skip / limit) + 1,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit)
          }
        }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Get changes made by a specific CMS user
   */
  /**
   * Get all changelog entries with pagination
   */
  async getChangelogs(req: Request<{}, {}, {}, ChangelogQuery>, res: Response) {
    try {
      const { limit = 50, skip = 0, from_date, to_date, sort } = req.query;
      
      const result = await this.changelogService.getChangelogs({
        limit,
        skip,
        from_date: from_date ? new Date(from_date) : undefined,
        to_date: to_date ? new Date(to_date) : undefined,
        sort: sort || { field: 'modified_at', order: 'desc' }
      });

      res.status(200).json({
        success: true,
        data: {
          changes: result.changes,
          pagination: {
            page: Math.floor(skip / limit) + 1,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit)
          }
        }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async getCmsUserChanges(req: Request<{ id: string }, {}, {}, ChangelogQuery>, res: Response) {
    try {
      const { id } = req.params;
      const { limit = 50, skip = 0, from_date, to_date, sort } = req.query;
      
      const result = await this.changelogService.getCmsUserChanges(parseInt(id), {
        limit,
        skip,
        from_date: from_date ? new Date(from_date) : undefined,
        to_date: to_date ? new Date(to_date) : undefined,
        sort: sort || { field: 'modified_at', order: 'desc' }
      });

      res.status(200).json({
        success: true,
        data: {
          changes: result.changes,
          pagination: {
            page: Math.floor(skip / limit) + 1,
            limit,
            total: result.total,
            totalPages: Math.ceil(result.total / limit)
          }
        }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }

  async count(req: Request, res: Response) {
    try {
      const total = await this.service.count();
      
      res.status(200).json({
        success: true,
        data: { total }
      });
    } catch (error) {
      ErrorHandler.handleDatabaseError(error);
    }
  }
}