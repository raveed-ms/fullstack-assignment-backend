// Utility functions for handling Player metadata

export function flattenMetadata(metadata: any): any {
  if (!metadata || typeof metadata !== 'object') {
    return {};
  }

  const flattened: any = {};

  // Chat data
  if (metadata.ChatData?.GlobalChat) {
    flattened.chatRole = metadata.ChatData.GlobalChat.Role || 0;
    flattened.chatBanned = metadata.ChatData.GlobalChat.Banned || false;
  }

  // Bot user
  flattened.isBotUser = metadata.IsBotUser || false;

  // Stats data
  if (metadata.StatsData) {
    flattened.statsGIR = metadata.StatsData.GIR || 0;
    flattened.statsWinRatio = metadata.StatsData.WinRatio || 0;
    flattened.statsLongestDrive = metadata.StatsData.LongestDrive || 0;
    flattened.statsLongestPutt = metadata.StatsData.LongestPutt || 0;
    flattened.statsLongestChip = metadata.StatsData.LongestChip || 0;
    flattened.statsHoleInOneCount = metadata.StatsData.HoleInOneCount || 0;
    flattened.statsTotalAttempted = metadata.StatsData.TotalAttempted || 0;

    // Holes stats badges
    if (metadata.StatsData.HolesStats?.Badges) {
      flattened.statsSpeedKing = metadata.StatsData.HolesStats.Badges.SpeedKing || 0;
      flattened.statsPuttMaster = metadata.StatsData.HolesStats.Badges.PuttMaster || 0;
      flattened.statsPerfectRound = metadata.StatsData.HolesStats.Badges.PerfectRound || 0;
      flattened.statsSharpShooter = metadata.StatsData.HolesStats.Badges.SharpShooter || 0;
      flattened.statsRecoveryMaster = metadata.StatsData.HolesStats.Badges.RecoveryMaster || 0;
    }
  }

  // Earnings data
  if (metadata.EarningData) {
    flattened.earningsRanking = metadata.EarningData.Ranking || -1;
    flattened.earningsCashEarned = metadata.EarningData.CashEarned || 0;
    flattened.earningsCoinsEarned = metadata.EarningData.CoinsEarned || 0;
  }

  // Payment info
  if (metadata.UserPaymentInfo) {
    flattened.isPayingUser = metadata.UserPaymentInfo.IsPaying || false;
  }

  // Career progress
  if (metadata.CareerProgressData) {
    flattened.careerXP = metadata.CareerProgressData.XP || 0;
    flattened.careerLevel = metadata.CareerProgressData.Level || 1;
    flattened.careerLeague = metadata.CareerProgressData.League || 0;
  }

  // Avatar data
  if (metadata.AvatarData) {
    flattened.avatarType = metadata.AvatarData.Type || 0;
    flattened.avatarIndex = metadata.AvatarData.Index || 0;
  }

  return flattened;
}

export function flattenWallet(wallet: any): any {
  if (!wallet || typeof wallet !== 'object') {
    return { walletCoins: 0, walletBonusCash: 0 };
  }

  return {
    walletCoins: wallet.Coins || 0,
    walletBonusCash: wallet.BonusCash || 0
  };
}

export function flattenPlayer(player: any): any {
  if (!player) return null;

  const metadata = typeof player.metadata === 'string' 
    ? JSON.parse(player.metadata || '{}') 
    : player.metadata || {};
  
  const wallet = typeof player.wallet === 'string' 
    ? JSON.parse(player.wallet || '{}') 
    : player.wallet || {};

  return {
    // Standard fields
    id: player.id,
    username: player.username,
    display_name: player.display_name,
    avatar_url: player.avatar_url,
    lang_tag: player.lang_tag,
    location: player.location,
    timezone: player.timezone,
    email: player.email,
    password: player.password,
    edge_count: player.edge_count,
    create_time: player.create_time,
    update_time: player.update_time,
    verify_time: player.verify_time,
    disable_time: player.disable_time,
    
    // Social/Platform IDs
    facebook_id: player.facebook_id,
    google_id: player.google_id,
    gamecenter_id: player.gamecenter_id,
    steam_id: player.steam_id,
    custom_id: player.custom_id,
    facebook_instant_game_id: player.facebook_instant_game_id,
    apple_id: player.apple_id,
    
    // Flattened wallet
    ...flattenWallet(wallet),
    
    // Flattened metadata
    ...flattenMetadata(metadata),
    
    // MOU from storage table
    mou: player.mou ? parseFloat(player.mou) : 0,
    
    // Cash Deposit from storage table
    cashDeposit: player.user_cash_deposit ? parseFloat(player.user_cash_deposit) : 0
  };
}