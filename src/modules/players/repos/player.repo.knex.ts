import { Knex } from 'knex';
import { PlayerRepo } from './player.repo';
import { FlattenedPlayer } from '../types/player';
import { ErrorHandler } from '../../../shared';
import { ErrorCodes } from '../../../shared/errors/errorCodes';
import { getCurrentUTC } from '../../../shared/utils/dateUtils';
import { flattenPlayer } from '../utils/metadata';
import { ChangelogService } from '../services/changelog.service';

// Helper function to get JSON path for metadata fields
function getMetadataJsonPath(field: string): string | null {
  const pathMap: { [key: string]: string } = {
    // Chat data
    chatRole: 'ChatData.GlobalChat.Role',
    chatBanned: 'ChatData.GlobalChat.Banned',
    
    // Bot user
    isBotUser: 'IsBotUser',
    
    // Stats data
    statsGIR: 'StatsData.GIR',
    statsWinRatio: 'StatsData.WinRatio',
    statsLongestDrive: 'StatsData.LongestDrive',
    statsLongestPutt: 'StatsData.LongestPutt',
    statsLongestChip: 'StatsData.LongestChip',
    statsHoleInOneCount: 'StatsData.HoleInOneCount',
    statsTotalAttempted: 'StatsData.TotalAttempted',
    
    // Badges
    statsSpeedKing: 'StatsData.HolesStats.Badges.SpeedKing',
    statsPuttMaster: 'StatsData.HolesStats.Badges.PuttMaster',
    statsPerfectRound: 'StatsData.HolesStats.Badges.PerfectRound',
    statsSharpShooter: 'StatsData.HolesStats.Badges.SharpShooter',
    statsRecoveryMaster: 'StatsData.HolesStats.Badges.RecoveryMaster',
    
    // Earnings
    earningsRanking: 'EarningData.Ranking',
    earningsCashEarned: 'EarningData.CashEarned',
    earningsCoinsEarned: 'EarningData.CoinsEarned',
    
    // Payment info
    isPayingUser: 'UserPaymentInfo.IsPaying',
    
    // Career
    careerXP: 'CareerProgressData.XP',
    careerLevel: 'CareerProgressData.Level',
    careerLeague: 'CareerProgressData.League',
    
    // Avatar
    avatarType: 'AvatarData.Type',
    avatarIndex: 'AvatarData.Index'
  };
  
  return pathMap[field] || null;
}

// Helper function to get JSON path for wallet fields
function getWalletJsonPath(field: string): string | null {
  const pathMap: { [key: string]: string } = {
    Coins: 'Coins',
    BonusCash: 'BonusCash'
  };
  
  return pathMap[field] || null;
}

// Helper function to build PostgreSQL JSONB path
function buildJsonbPath(baseField: string, jsonPath: string): string {
  const pathParts = jsonPath.split('.');
  let jsonbPath = baseField;
  
  // Build the JSONB path using -> operator
  for (const part of pathParts) {
    jsonbPath += `->'${part}'`;
  }
  
  return jsonbPath;
}

export function knexPlayerRepo(
  playerDb: Knex,
  changelogService: ChangelogService
): PlayerRepo {
  const table = 'users';

  return {
    async find(query = {}) {
      // Handle query parameters
      const { $limit, $skip, $sort, $select, search, limit, skip, sort, select, ...whereClause } = query;
      
      // Join with storage table to get MOU data
      let queryBuilder = playerDb(table)
        .leftJoin('storage as storage_mou', function() {
          this.on('users.id', '=', 'storage_mou.user_id')
            .andOn('storage_mou.collection', '=', playerDb.raw("'Progress'"))
            .andOn('storage_mou.key', '=', playerDb.raw("'PlayerRatingData'"));
        })
        .leftJoin('storage as storage_cash', function() {
          this.on('users.id', '=', 'storage_cash.user_id')
            .andOn('storage_cash.collection', '=', playerDb.raw("'UserState'"))
            .andOn('storage_cash.key', '=', playerDb.raw("'UserStats'"));
        });
      
      // Apply where conditions for direct database columns
      const directColumns = [
        'username', 'display_name', 'avatar_url', 'lang_tag', 'location', 
        'timezone', 'email', 'password', 'edge_count', 'create_time', 
        'update_time', 'verify_time', 'disable_time', 'facebook_id', 
        'google_id', 'gamecenter_id', 'steam_id', 'custom_id', 
        'facebook_instant_game_id', 'apple_id',
        // Date range filter keys
        'createTimeFrom', 'createTimeTo', 'updateTimeFrom', 'updateTimeTo'
      ];
      
      const directFilters: any = {};
      const metadataFilters: any = {};
      const walletFilters: any = {};
      
      // Separate filters by type
      Object.entries(whereClause).forEach(([key, value]) => {
        if (directColumns.includes(key)) {
          directFilters[key] = value;
        } else if (key.startsWith('wallet')) {
          walletFilters[key] = value;
        } else {
          // Assume it's a metadata field
          metadataFilters[key] = value;
        }
      });
      
      // Apply direct column filters with date range support
      if (Object.keys(directFilters).length > 0) {
        // Handle date range filters separately
        const dateRangeFilters = ['createTimeFrom', 'createTimeTo', 'updateTimeFrom', 'updateTimeTo'];
        const regularFilters: any = {};
        
        Object.entries(directFilters).forEach(([key, value]) => {
          if (dateRangeFilters.includes(key)) {
            // Handle date range filters
            if (key === 'createTimeFrom' && value) {
              queryBuilder = queryBuilder.where('users.create_time', '>=', value);
            } else if (key === 'createTimeTo' && value) {
              queryBuilder = queryBuilder.where('users.create_time', '<=', value);
            } else if (key === 'updateTimeFrom' && value) {
              queryBuilder = queryBuilder.where('users.update_time', '>=', value);
            } else if (key === 'updateTimeTo' && value) {
              queryBuilder = queryBuilder.where('users.update_time', '<=', value);
            }
          } else {
            regularFilters[key] = value;
          }
        });
        
        // Apply regular direct column filters
        if (Object.keys(regularFilters).length > 0) {
          queryBuilder = queryBuilder.where(regularFilters);
        }
      }
      
      // Apply MOU filter from storage table
      if (metadataFilters.mou !== undefined) {
        const mouValue = metadataFilters.mou;
        if (typeof mouValue === 'object' && mouValue !== null && !Array.isArray(mouValue)) {
          const rangeValue = mouValue as any;
          // Handle range queries for MOU
          if (rangeValue.$gte !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric >= ?', [rangeValue.$gte]);
          }
          if (rangeValue.$lte !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric <= ?', [rangeValue.$lte]);
          }
          if (rangeValue.$gt !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric > ?', [rangeValue.$gt]);
          }
          if (rangeValue.$lt !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric < ?', [rangeValue.$lt]);
          }
        } else {
          // Handle exact match for MOU
          queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric = ?', [mouValue]);
        }
        // Remove MOU from metadataFilters to avoid double processing
        delete metadataFilters.mou;
      }

      // Apply Cash Deposit filter from storage table
      if (metadataFilters.cashDeposit !== undefined) {
        const cashDepositValue = metadataFilters.cashDeposit;
        if (typeof cashDepositValue === 'object' && cashDepositValue !== null && !Array.isArray(cashDepositValue)) {
          const rangeValue = cashDepositValue as any;
          // Handle range queries for Cash Deposit
          if (rangeValue.$gte !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric >= ?', [rangeValue.$gte]);
          }
          if (rangeValue.$lte !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric <= ?', [rangeValue.$lte]);
          }
          if (rangeValue.$gt !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric > ?', [rangeValue.$gt]);
          }
          if (rangeValue.$lt !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric < ?', [rangeValue.$lt]);
          }
        } else {
          // Handle exact match for Cash Deposit
          queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric = ?', [cashDepositValue]);
        }
        // Remove Cash Deposit from metadataFilters to avoid double processing
        delete metadataFilters.cashDeposit;
      }
      
      // Apply metadata filters
      Object.entries(metadataFilters).forEach(([key, value]) => {
        const jsonPath = getMetadataJsonPath(key);
        if (jsonPath) {
          const jsonbPath = buildJsonbPath('metadata', jsonPath);
          
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            const rangeValue = value as any;
            // Handle range queries
            if (rangeValue.$gte !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric >= ?`, [rangeValue.$gte]);
            }
            if (rangeValue.$lte !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric <= ?`, [rangeValue.$lte]);
            }
            if (rangeValue.$gt !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric > ?`, [rangeValue.$gt]);
            }
            if (rangeValue.$lt !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric < ?`, [rangeValue.$lt]);
            }
            if (rangeValue.$in !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::text IN (?)`, [rangeValue.$in]);
            }
          } else {
            // Handle exact match - check if it's a boolean, number, or string
            if (typeof value === 'boolean') {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::boolean = ?`, [value]);
            } else if (typeof value === 'number') {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric = ?`, [value]);
            } else {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::text = ?`, [value]);
            }
          }
        }
      });
      
      // Apply wallet filters
      Object.entries(walletFilters).forEach(([key, value]) => {
        const walletField = key.replace('wallet', '');
        const jsonPath = getWalletJsonPath(walletField);
        if (jsonPath) {
          const jsonbPath = buildJsonbPath('wallet', jsonPath);
          
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            const rangeValue = value as any;
            // Handle range queries
            if (rangeValue.$gte !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric >= ?`, [rangeValue.$gte]);
            }
            if (rangeValue.$lte !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric <= ?`, [rangeValue.$lte]);
            }
            if (rangeValue.$gt !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric > ?`, [rangeValue.$gt]);
            }
            if (rangeValue.$lt !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric < ?`, [rangeValue.$lt]);
            }
          } else {
            // Handle exact match
            if (typeof value === 'number') {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric = ?`, [value]);
            } else {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::text = ?`, [value]);
            }
          }
        }
      });
      
      // Apply field-specific search functionality
      if (query.searchUsername) {
        queryBuilder = queryBuilder.where('username', 'ilike', `%${query.searchUsername}%`);
      }
      
      if (query.searchDisplayName) {
        queryBuilder = queryBuilder.where('display_name', 'ilike', `%${query.searchDisplayName}%`);
      }
      
      if (query.searchUuid) {
        queryBuilder = queryBuilder.where(playerDb.raw('CAST(id AS TEXT)'), 'ilike', `%${query.searchUuid}%`);
      }
      
      if (query.searchEmail) {
        queryBuilder = queryBuilder.where('email', 'ilike', `%${query.searchEmail}%`);
      }
      
      // Apply sorting
      if ($sort || sort) {
        let sortObj = $sort || sort;
        // If sort is a string (JSON), parse it
        if (typeof sortObj === 'string') {
          try {
            sortObj = JSON.parse(sortObj);
          } catch (e) {
            console.warn('Invalid sort parameter:', sortObj);
            sortObj = {};
          }
        }
        // Handle new format: { field: "username", order: "asc" }
        if (sortObj.field && sortObj.order) {
          const field = sortObj.field;
          const orderStr = (sortObj.order as string).toLowerCase();
          
          if (directColumns.includes(field)) {
            // Direct column sorting
            queryBuilder = queryBuilder.orderBy(field, orderStr as 'asc' | 'desc');
          } else if (field === 'mou') {
            // MOU field sorting from storage table
            queryBuilder = queryBuilder.orderByRaw(`COALESCE(storage_mou.value->>'Mou', '0')::numeric ${orderStr.toUpperCase()}`);
          } else if (field === 'cashDeposit') {
            // Cash Deposit field sorting from storage table
            queryBuilder = queryBuilder.orderByRaw(`COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric ${orderStr.toUpperCase()}`);
          } else if (field.startsWith('wallet')) {
            // Wallet field sorting
            const walletField = field.replace('wallet', '');
            const jsonPath = getWalletJsonPath(walletField);
            if (jsonPath) {
              const jsonbPath = buildJsonbPath('wallet', jsonPath);
              queryBuilder = queryBuilder.orderByRaw(`COALESCE((${jsonbPath})::numeric, 0) ${orderStr.toUpperCase()}`);
            }
                      } else {
              // Metadata field sorting
              const jsonPath = getMetadataJsonPath(field);
              if (jsonPath) {
                const jsonbPath = buildJsonbPath('metadata', jsonPath);
                queryBuilder = queryBuilder.orderByRaw(`COALESCE((${jsonbPath})::numeric, 0) ${orderStr.toUpperCase()}`);
              }
            }
        } else {
          // Handle old format: { "username": "asc" }
          Object.entries(sortObj).forEach(([field, order]) => {
            const orderStr = (order as string).toLowerCase();
            if (directColumns.includes(field)) {
              // Direct column sorting
              queryBuilder = queryBuilder.orderBy(field, orderStr as 'asc' | 'desc');
            } else if (field === 'mou') {
              // MOU field sorting from storage table
              queryBuilder = queryBuilder.orderByRaw(`COALESCE(storage_mou.value->>'Mou', '0')::numeric ${orderStr.toUpperCase()}`);
            } else if (field === 'cashDeposit') {
              // Cash Deposit field sorting from storage table
              queryBuilder = queryBuilder.orderByRaw(`COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric ${orderStr.toUpperCase()}`);
            } else if (field.startsWith('wallet')) {
              // Wallet field sorting
              const walletField = field.replace('wallet', '');
              const jsonPath = getWalletJsonPath(walletField);
              if (jsonPath) {
                const jsonbPath = buildJsonbPath('wallet', jsonPath);
                queryBuilder = queryBuilder.orderByRaw(`COALESCE((${jsonbPath})::numeric, 0) ${orderStr.toUpperCase()}`);
              }
            } else {
              // Metadata field sorting
              const jsonPath = getMetadataJsonPath(field);
              if (jsonPath) {
                const jsonbPath = buildJsonbPath('metadata', jsonPath);
                queryBuilder = queryBuilder.orderByRaw(`COALESCE((${jsonbPath})::numeric, 0) ${orderStr.toUpperCase()}`);
              }
            }
          });
        }
      } else {
        // Default sorting by update_time
        queryBuilder = queryBuilder.orderBy('update_time', 'desc');
      }
      
      // Apply pagination
      if ($limit || limit) {
        queryBuilder = queryBuilder.limit($limit || limit);
      }
      if ($skip || skip) {
        queryBuilder = queryBuilder.offset($skip || skip);
      }
      
      // Apply field selection
      if ($select || select) {
        queryBuilder = queryBuilder.select($select || select);
      } else {
        // Select all fields from users table plus metadata, wallet, MOU and Cash Deposit from storage table
        queryBuilder = queryBuilder.select([
          'users.*',
          'users.metadata',
          'users.wallet',
          playerDb.raw('COALESCE(storage_mou.value->>\'Mou\', \'0\') as mou'),
          playerDb.raw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\') as user_cash_deposit')
        ]);
      }
      
      const rows = await queryBuilder;
      
      // Flatten the results
      return rows.map(flattenPlayer).filter(Boolean) as FlattenedPlayer[];
    },

    async get(id: string) {
      const row = await playerDb(table)
        .select(['*', 'metadata', 'wallet'])
        .where({ id })
        .first();
      if (!row) {
        ErrorHandler.handleNotFound(`Player with id ${id} not found`);
      }
      
      const flattened = flattenPlayer(row);
      if (!flattened) {
        ErrorHandler.handleDatabaseError(new Error(`Failed to flatten player data for id ${id}`));
      }
      
      return flattened;
    },

    async update(
      id: string,
      data: Partial<FlattenedPlayer>,
      cmsUserId: number,
      reason: string
    ) {
      try {
        // Handle empty updates gracefully - return existing player
        if (!data || Object.keys(data).length === 0) {
          return await this.get(id);
        }
        
        // Get current player data to merge with updates
        const currentRow = await playerDb(table).where({ id }).first();
        if (!currentRow) {
          ErrorHandler.handleNotFound(`Player with id ${id} not found`);
        }
        
        // Separate direct database columns from flattened fields
        const directColumns = [
          'username', 'display_name', 'avatar_url', 'lang_tag', 'location', 
          'timezone', 'email', 'password', 'edge_count', 'create_time', 
          'update_time', 'verify_time', 'disable_time', 'facebook_id', 
          'google_id', 'gamecenter_id', 'steam_id', 'custom_id', 
          'facebook_instant_game_id', 'apple_id'
        ];
        
        const directUpdates: any = {};
        const metadataUpdates: any = {};
        const walletUpdates: any = {};
        
        // Process each field
        Object.entries(data).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (directColumns.includes(key)) {
              // Direct database column
              directUpdates[key] = value;
            } else if (key.startsWith('wallet')) {
              // Wallet field - extract the actual field name
              const walletField = key.replace('wallet', '');
              walletUpdates[walletField.charAt(0).toUpperCase() + walletField.slice(1)] = value;
            } else {
              // Metadata field - map to correct structure
              if (key === 'chatRole') {
                if (!metadataUpdates.ChatData) metadataUpdates.ChatData = {};
                if (!metadataUpdates.ChatData.GlobalChat) metadataUpdates.ChatData.GlobalChat = {};
                metadataUpdates.ChatData.GlobalChat.Role = value;
              } else if (key === 'chatBanned') {
                if (!metadataUpdates.ChatData) metadataUpdates.ChatData = {};
                if (!metadataUpdates.ChatData.GlobalChat) metadataUpdates.ChatData.GlobalChat = {};
                metadataUpdates.ChatData.GlobalChat.Banned = value;
              } else if (key === 'isBotUser') {
                metadataUpdates.IsBotUser = value;
              } else if (key.startsWith('stats')) {
                if (!metadataUpdates.StatsData) metadataUpdates.StatsData = {};
                const statsField = key.replace('stats', '');
                if (statsField === 'GIR') {
                  metadataUpdates.StatsData.GIR = value;
                } else if (statsField === 'WinRatio') {
                  metadataUpdates.StatsData.WinRatio = value;
                } else if (statsField === 'LongestDrive') {
                  metadataUpdates.StatsData.LongestDrive = value;
                } else if (statsField === 'LongestPutt') {
                  metadataUpdates.StatsData.LongestPutt = value;
                } else if (statsField === 'LongestChip') {
                  metadataUpdates.StatsData.LongestChip = value;
                } else if (statsField === 'HoleInOneCount') {
                  metadataUpdates.StatsData.HoleInOneCount = value;
                } else if (statsField === 'TotalAttempted') {
                  metadataUpdates.StatsData.TotalAttempted = value;
                } else if (statsField.startsWith('SpeedKing') || statsField.startsWith('PuttMaster') || 
                          statsField.startsWith('PerfectRound') || statsField.startsWith('SharpShooter') || 
                          statsField.startsWith('RecoveryMaster')) {
                  if (!metadataUpdates.StatsData.HolesStats) metadataUpdates.StatsData.HolesStats = {};
                  if (!metadataUpdates.StatsData.HolesStats.Badges) metadataUpdates.StatsData.HolesStats.Badges = {};
                  metadataUpdates.StatsData.HolesStats.Badges[statsField] = value;
                }
              } else if (key.startsWith('earnings')) {
                if (!metadataUpdates.EarningData) metadataUpdates.EarningData = {};
                const earningsField = key.replace('earnings', '');
                if (earningsField === 'Ranking') {
                  metadataUpdates.EarningData.Ranking = value;
                } else if (earningsField === 'CashEarned') {
                  metadataUpdates.EarningData.CashEarned = value;
                } else if (earningsField === 'CoinsEarned') {
                  metadataUpdates.EarningData.CoinsEarned = value;
                }
              } else if (key === 'isPayingUser') {
                if (!metadataUpdates.UserPaymentInfo) metadataUpdates.UserPaymentInfo = {};
                metadataUpdates.UserPaymentInfo.IsPaying = value;
              } else if (key.startsWith('career')) {
                if (!metadataUpdates.CareerProgressData) metadataUpdates.CareerProgressData = {};
                const careerField = key.replace('career', '');
                if (careerField === 'XP') {
                  metadataUpdates.CareerProgressData.XP = value;
                } else if (careerField === 'Level') {
                  metadataUpdates.CareerProgressData.Level = value;
                } else if (careerField === 'League') {
                  metadataUpdates.CareerProgressData.League = value;
                }
              } else if (key.startsWith('avatar')) {
                if (!metadataUpdates.AvatarData) metadataUpdates.AvatarData = {};
                const avatarField = key.replace('avatar', '');
                if (avatarField === 'Type') {
                  metadataUpdates.AvatarData.Type = value;
                } else if (avatarField === 'Index') {
                  metadataUpdates.AvatarData.Index = value;
                }
              }
            }
          }
        });
        
        // Add update_time to direct updates - ensure UTC
        directUpdates.update_time = getCurrentUTC();
        
        // Prepare the final update object
        const finalUpdate: any = { ...directUpdates };
        
        // Deep merge function for nested objects
        const deepMerge = (target: any, source: any): any => {
          const result = { ...target };
          for (const key in source) {
            if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
              result[key] = deepMerge(result[key] || {}, source[key]);
            } else {
              result[key] = source[key];
            }
          }
          return result;
        };

        // Handle metadata updates
        if (Object.keys(metadataUpdates).length > 0) {
          // Get current metadata and merge properly
          const currentMetadata = currentRow.metadata || {};
          const mergedMetadata = deepMerge(currentMetadata, metadataUpdates);
          finalUpdate.metadata = JSON.stringify(mergedMetadata);
        }
        
        // Handle wallet updates
        if (Object.keys(walletUpdates).length > 0) {
          // Get current wallet and merge properly
          const currentWallet = currentRow.wallet || {};
          const mergedWallet = deepMerge(currentWallet, walletUpdates);
          finalUpdate.wallet = JSON.stringify(mergedWallet);
        }
        
        // If no valid data after processing, return existing player
        if (Object.keys(finalUpdate).length === 0) {
          return await this.get(id);
        }
        
        const [row] = await playerDb(table).where({ id }).update(finalUpdate).returning('*');
        if (!row) {
          ErrorHandler.handleNotFound(`Player with id ${id} not found`);
        }
        
        const updatedPlayer = flattenPlayer(row);
        if (!updatedPlayer) {
          ErrorHandler.handleDatabaseError(new Error(`Failed to flatten updated player data for id ${id}`));
        }

        // Create changelog entry
        await changelogService.createChangelogEntry(
          id,
          cmsUserId,
          flattenPlayer(currentRow),
          updatedPlayer,
          reason
        );
        
        return updatedPlayer;
      } catch (error: any) {
        // Handle unique constraint violations
        if (error.code === ErrorCodes.UNIQUE_VIOLATION) {
          if (data.email) {
            ErrorHandler.handleUniqueViolation('email', data.email);
          }
          if (data.username) {
            ErrorHandler.handleUniqueViolation('username', data.username);
          }
        }
        ErrorHandler.handleDatabaseError(error);
      }
    },

    async count(query = {}) {
      const { search, $limit, $skip, $sort, $select, limit, skip, sort, select, ...whereClause } = query;
      
      // Join with storage table to get MOU data for filtering
      let queryBuilder = playerDb(table)
        .leftJoin('storage as storage_mou', function() {
          this.on('users.id', '=', 'storage_mou.user_id')
            .andOn('storage_mou.collection', '=', playerDb.raw("'Progress'"))
            .andOn('storage_mou.key', '=', playerDb.raw("'PlayerRatingData'"));
        })
        .leftJoin('storage as storage_cash', function() {
          this.on('users.id', '=', 'storage_cash.user_id')
            .andOn('storage_cash.collection', '=', playerDb.raw("'UserState'"))
            .andOn('storage_cash.key', '=', playerDb.raw("'UserStats'"));
        })
        .count('users.id as count');
      
      // Apply where conditions for direct database columns
      const directColumns = [
        'username', 'display_name', 'avatar_url', 'lang_tag', 'location', 
        'timezone', 'email', 'password', 'edge_count', 'create_time', 
        'update_time', 'verify_time', 'disable_time', 'facebook_id', 
        'google_id', 'gamecenter_id', 'steam_id', 'custom_id', 
        'facebook_instant_game_id', 'apple_id',
        // Date range filter keys
        'createTimeFrom', 'createTimeTo', 'updateTimeFrom', 'updateTimeTo'
      ];
      
      const directFilters: any = {};
      const metadataFilters: any = {};
      const walletFilters: any = {};
      
      // Separate filters by type
      Object.entries(whereClause).forEach(([key, value]) => {
        if (directColumns.includes(key)) {
          directFilters[key] = value;
        } else if (key.startsWith('wallet')) {
          walletFilters[key] = value;
        } else {
          // Assume it's a metadata field
          metadataFilters[key] = value;
        }
      });
      
      // Apply direct column filters with date range support
      if (Object.keys(directFilters).length > 0) {
        // Handle date range filters separately
        const dateRangeFilters = ['createTimeFrom', 'createTimeTo', 'updateTimeFrom', 'updateTimeTo'];
        const regularFilters: any = {};
        
        Object.entries(directFilters).forEach(([key, value]) => {
          if (dateRangeFilters.includes(key)) {
            // Handle date range filters
            if (key === 'createTimeFrom' && value) {
              queryBuilder = queryBuilder.where('users.create_time', '>=', value);
            } else if (key === 'createTimeTo' && value) {
              queryBuilder = queryBuilder.where('users.create_time', '<=', value);
            } else if (key === 'updateTimeFrom' && value) {
              queryBuilder = queryBuilder.where('users.update_time', '>=', value);
            } else if (key === 'updateTimeTo' && value) {
              queryBuilder = queryBuilder.where('users.update_time', '<=', value);
            }
          } else {
            regularFilters[key] = value;
          }
        });
        
        // Apply regular direct column filters
        if (Object.keys(regularFilters).length > 0) {
          queryBuilder = queryBuilder.where(regularFilters);
        }
      }
      
      // Apply MOU filter from storage table
      if (metadataFilters.mou !== undefined) {
        const mouValue = metadataFilters.mou;
        if (typeof mouValue === 'object' && mouValue !== null && !Array.isArray(mouValue)) {
          const rangeValue = mouValue as any;
          // Handle range queries for MOU
          if (rangeValue.$gte !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric >= ?', [rangeValue.$gte]);
          }
          if (rangeValue.$lte !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric <= ?', [rangeValue.$lte]);
          }
          if (rangeValue.$gt !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric > ?', [rangeValue.$gt]);
          }
          if (rangeValue.$lt !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric < ?', [rangeValue.$lt]);
          }
        } else {
          // Handle exact match for MOU
          queryBuilder = queryBuilder.whereRaw('COALESCE(storage_mou.value->>\'Mou\', \'0\')::numeric = ?', [mouValue]);
        }
        // Remove MOU from metadataFilters to avoid double processing
        delete metadataFilters.mou;
      }
      // Apply Cash Deposit filter from storage table
      if (metadataFilters.cashDeposit !== undefined) {
        const cashDepositValue = metadataFilters.cashDeposit;
        if (typeof cashDepositValue === 'object' && cashDepositValue !== null && !Array.isArray(cashDepositValue)) {
          const rangeValue = cashDepositValue as any;
          // Handle range queries for Cash Deposit
          if (rangeValue.$gte !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric >= ?', [rangeValue.$gte]);
          }
          if (rangeValue.$lte !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric <= ?', [rangeValue.$lte]);
          }
          if (rangeValue.$gt !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric > ?', [rangeValue.$gt]);
          }
          if (rangeValue.$lt !== undefined) {
            queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric < ?', [rangeValue.$lt]);
          }
        } else {
          // Handle exact match for Cash Deposit
          queryBuilder = queryBuilder.whereRaw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\')::numeric = ?', [cashDepositValue]);
        }
        // Remove Cash Deposit from metadataFilters to avoid double processing
        delete metadataFilters.cashDeposit;
      }
      
      // Apply metadata filters
      Object.entries(metadataFilters).forEach(([key, value]) => {
        const jsonPath = getMetadataJsonPath(key);
        if (jsonPath) {
          const jsonbPath = buildJsonbPath('metadata', jsonPath);
          
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            const rangeValue = value as any;
            // Handle range queries
            if (rangeValue.$gte !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric >= ?`, [rangeValue.$gte]);
            }
            if (rangeValue.$lte !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric <= ?`, [rangeValue.$lte]);
            }
            if (rangeValue.$gt !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric > ?`, [rangeValue.$gt]);
            }
            if (rangeValue.$lt !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric < ?`, [rangeValue.$lt]);
            }
            if (rangeValue.$in !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::text IN (?)`, [rangeValue.$in]);
            }
          } else {
            // Handle exact match - check if it's a boolean, number, or string
            if (typeof value === 'boolean') {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::boolean = ?`, [value]);
            } else if (typeof value === 'number') {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric = ?`, [value]);
            } else {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::text = ?`, [value]);
            }
          }
        }
      });
      
      // Apply wallet filters
      Object.entries(walletFilters).forEach(([key, value]) => {
        const walletField = key.replace('wallet', '');
        const jsonPath = getWalletJsonPath(walletField);
        if (jsonPath) {
          const jsonbPath = buildJsonbPath('wallet', jsonPath);
          
          if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
            const rangeValue = value as any;
            // Handle range queries
            if (rangeValue.$gte !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric >= ?`, [rangeValue.$gte]);
            }
            if (rangeValue.$lte !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric <= ?`, [rangeValue.$lte]);
            }
            if (rangeValue.$gt !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric > ?`, [rangeValue.$gt]);
            }
            if (rangeValue.$lt !== undefined) {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric < ?`, [rangeValue.$lt]);
            }
          } else {
            // Handle exact match
            if (typeof value === 'number') {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::numeric = ?`, [value]);
            } else {
              queryBuilder = queryBuilder.whereRaw(`(${jsonbPath})::text = ?`, [value]);
            }
          }
        }
      });
      
      // Apply search functionality
      if (search) {
        queryBuilder = queryBuilder.where(function(this: any) {
          // Prefix search for id, email, and username (match from the left)
          // Cast UUID to text for ILIKE comparison
          this.whereRaw('id IS NOT NULL AND id::text ILIKE ?', [`${search}%`])
            .orWhereRaw('email IS NOT NULL AND email ILIKE ?', [`${search}%`])
            .orWhereRaw('username IS NOT NULL AND username ILIKE ?', [`${search}%`])
            // Substring search for display_name (keep existing behavior)
            .orWhereRaw('display_name IS NOT NULL AND display_name ILIKE ?', [`%${search}%`]);
        });
      }
      
      const result = await queryBuilder;
      return parseInt(result[0].count as string);
    }
  };
}

