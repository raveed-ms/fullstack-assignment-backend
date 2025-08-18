import { Type, Static } from '@sinclair/typebox';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import ajvErrors from 'ajv-errors';

const ajv = new Ajv({ 
  allErrors: true, 
  removeAdditional: false, 
  useDefaults: false,
  coerceTypes: true // Enable type coercion for query parameters
});
addFormats(ajv);
ajvErrors(ajv);

// Player Update Schema for PATCH /players/:id
export const playerUpdateSchema = Type.Object({
  data: Type.Object({
    // Basic player fields
    username: Type.Optional(Type.String({ 
      minLength: 3, 
      maxLength: 50,
      // pattern: '^[a-zA-Z0-9_-]+$',
      errorMessage: 'Username must be 3-50 characters, alphanumeric with underscores and hyphens only'
    })),
    display_name: Type.Optional(Type.String({ 
      minLength: 2, 
      maxLength: 100,
      errorMessage: 'Display name must be 2-100 characters'
    })),
    avatar_url: Type.Optional(Type.String({ 
      format: 'uri',
      errorMessage: 'Avatar URL must be a valid URL'
    })),
    lang_tag: Type.Optional(Type.String({ 
      minLength: 2, 
      maxLength: 10,
      pattern: '^[a-z]{2}(-[A-Z]{2})?$',
      errorMessage: 'Language tag must be in format: en, en-US, etc.'
    })),
    location: Type.Optional(Type.String({ 
      minLength: 2, 
      maxLength: 100,
      errorMessage: 'Location must be 2-100 characters'
    })),
    timezone: Type.Optional(Type.String({ 
      minLength: 3, 
      maxLength: 50,
      errorMessage: 'Timezone must be 3-50 characters'
    })),
    email: Type.Optional(Type.String({ 
      format: 'email',
      errorMessage: 'Please provide a valid email address'
    })),
    
    // Social/Platform IDs
    facebook_id: Type.Optional(Type.String({ 
      maxLength: 100,
      errorMessage: 'Facebook ID must be 100 characters or less'
    })),
    google_id: Type.Optional(Type.String({ 
      maxLength: 100,
      errorMessage: 'Google ID must be 100 characters or less'
    })),
    gamecenter_id: Type.Optional(Type.String({ 
      maxLength: 100,
      errorMessage: 'GameCenter ID must be 100 characters or less'
    })),
    steam_id: Type.Optional(Type.String({ 
      maxLength: 100,
      errorMessage: 'Steam ID must be 100 characters or less'
    })),
    custom_id: Type.Optional(Type.String({ 
      maxLength: 100,
      errorMessage: 'Custom ID must be 100 characters or less'
    })),
    facebook_instant_game_id: Type.Optional(Type.String({ 
      maxLength: 100,
      errorMessage: 'Facebook Instant Game ID must be 100 characters or less'
    })),
    apple_id: Type.Optional(Type.String({ 
      maxLength: 100,
      errorMessage: 'Apple ID must be 100 characters or less'
    })),
    
    // Wallet fields
    walletCoins: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Wallet coins must be between 0 and 999,999,999'
    })),
    walletBonusCash: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Wallet bonus cash must be between 0 and 999,999,999'
    })),
    
    // Chat and user status
    chatRole: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 2,
      errorMessage: 'Chat role must be 0 (User), 1 (Mod), or 2 (Admin)'
    })),
    chatBanned: Type.Optional(Type.Boolean({
      errorMessage: 'Chat banned must be true or false'
    })),
    isBotUser: Type.Optional(Type.Boolean({
      errorMessage: 'Is bot user must be true or false'
    })),
    
    // Stats fields
    statsGIR: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 100,
      errorMessage: 'Greens in Regulation must be between 0 and 100'
    })),
    statsWinRatio: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 100,
      errorMessage: 'Win ratio must be between 0 and 100'
    })),
    statsLongestDrive: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Longest drive must be between 0 and 1000'
    })),
    statsLongestPutt: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Longest putt must be between 0 and 1000'
    })),
    statsLongestChip: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Longest chip must be between 0 and 1000'
    })),
    statsHoleInOneCount: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Hole in one count must be between 0 and 1000'
    })),
    statsTotalAttempted: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 100000,
      errorMessage: 'Total attempted must be between 0 and 100,000'
    })),
    
    // Badge counts
    statsSpeedKing: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Speed King count must be between 0 and 1000'
    })),
    statsPuttMaster: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Putt Master count must be between 0 and 1000'
    })),
    statsPerfectRound: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Perfect Round count must be between 0 and 1000'
    })),
    statsSharpShooter: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Sharp Shooter count must be between 0 and 1000'
    })),
    statsRecoveryMaster: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Recovery Master count must be between 0 and 1000'
    })),
    
    // Earnings
    earningsRanking: Type.Optional(Type.Number({ 
      minimum: 1,
      maximum: 1000000,
      errorMessage: 'Earnings ranking must be between 1 and 1,000,000'
    })),
    earningsCashEarned: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Cash earned must be between 0 and 999,999,999'
    })),
    earningsCoinsEarned: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Coins earned must be between 0 and 999,999,999'
    })),
    isPayingUser: Type.Optional(Type.Boolean({
      errorMessage: 'Is paying user must be true or false'
    })),
    
    // Career progression
    careerXP: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Career XP must be between 0 and 999,999,999'
    })),
    careerLevel: Type.Optional(Type.Number({ 
      minimum: 1,
      maximum: 1000,
      errorMessage: 'Career level must be between 1 and 1000'
    })),
    careerLeague: Type.Optional(Type.Number({ 
      minimum: 1,
      maximum: 100,
      errorMessage: 'Career league must be between 1 and 100'
    })),
    
    // Avatar
    avatarType: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 100,
      errorMessage: 'Avatar type must be between 0 and 100'
    })),
    avatarIndex: Type.Optional(Type.Number({ 
      minimum: 0,
      maximum: 1000,
      errorMessage: 'Avatar index must be between 0 and 1000'
    }))
  }, {
    minProperties: 1,
    errorMessage: {
      minProperties: 'At least one field must be provided for update'
    }
  }),
  reason: Type.String({ 
    minLength: 5, 
    maxLength: 500,
    errorMessage: 'Change reason must be 5-500 characters'
  })
}, {
  additionalProperties: false,
  errorMessage: {
    additionalProperties: 'Only data and reason fields are allowed'
  }
});

export type PlayerUpdate = Static<typeof playerUpdateSchema>;

// Player Query Schema for GET /players
export const playerQuerySchema = Type.Object({
  limit: Type.Optional(Type.Number({ 
    minimum: 1, 
    // maximum: 100,
    default: 10,
    errorMessage: 'Limit must be between 1 and 100'
  })),
  skip: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Skip must be 0 or greater'
  })),
  // Field-specific search parameters
  searchUsername: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 50,
    errorMessage: 'Username search term must be 1-50 characters'
  })),
  searchDisplayName: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 100,
    errorMessage: 'Display name search term must be 1-100 characters'
  })),
  searchUuid: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 36,
    errorMessage: 'UUID search term must be 1-36 characters'
  })),
  searchEmail: Type.Optional(Type.String({ 
    minLength: 1,
    maxLength: 100,
    errorMessage: 'Email search term must be 1-100 characters'
  })),
  sort: Type.Optional(Type.Union([
    Type.String({ 
      maxLength: 200,
      errorMessage: 'Sort parameter must be a valid JSON string'
    }),
    Type.Object({
      field: Type.String({ 
        minLength: 1,
        maxLength: 50,
        errorMessage: 'Sort field must be 1-50 characters'
      }),
      order: Type.Union([
        Type.Literal('asc'),
        Type.Literal('desc')
      ], { errorMessage: 'Sort order must be asc or desc' })
    }, { errorMessage: 'Sort must have field and order properties' })
  ], { errorMessage: 'Sort parameter must be a valid JSON string or object' })),
  
  // Direct database columns
  username: Type.Optional(Type.String({ 
    minLength: 3,
    maxLength: 50,
    errorMessage: 'Username must be 3-50 characters'
  })),
  email: Type.Optional(Type.String({ 
    format: 'email',
    errorMessage: 'Please provide a valid email address'
  })),
  lang_tag: Type.Optional(Type.String({ 
    minLength: 2,
    maxLength: 10,
    errorMessage: 'Language tag must be 2-10 characters'
  })),
  location: Type.Optional(Type.String({ 
    minLength: 2,
    maxLength: 100,
    errorMessage: 'Location must be 2-100 characters'
  })),
  
  // Metadata filters
  chatRole: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 2,
    errorMessage: 'Chat role must be 0, 1, or 2'
  })),
  chatBanned: Type.Optional(Type.Boolean({
    errorMessage: 'Chat banned must be true or false'
  })),
  isBotUser: Type.Optional(Type.Boolean({
    errorMessage: 'Is bot user must be true or false'
  })),
  isPayingUser: Type.Optional(Type.Boolean({
    errorMessage: 'Is paying user must be true or false'
  })),
  
  // Stats filters
  statsGIR: Type.Optional(Type.Union([
    Type.Number({ 
      minimum: 0,
      maximum: 100,
      errorMessage: 'Greens in Regulation must be between 0 and 100'
    }),
    Type.Object({
      $gte: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
      $lte: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
      $gt: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
      $lt: Type.Optional(Type.Number({ minimum: 0, maximum: 100 }))
    }, { additionalProperties: false })
  ])),
  statsWinRatio: Type.Optional(Type.Union([
    Type.Number({ 
      minimum: 0,
      maximum: 100,
      errorMessage: 'Win ratio must be between 0 and 100'
    }),
    Type.Object({
      $gte: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
      $lte: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
      $gt: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
      $lt: Type.Optional(Type.Number({ minimum: 0, maximum: 100 }))
    }, { additionalProperties: false })
  ])),
  statsLongestDrive: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Longest drive must be between 0 and 1000'
  })),
  statsLongestPutt: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Longest putt must be between 0 and 1000'
  })),
  statsLongestChip: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Longest chip must be between 0 and 1000'
  })),
  statsHoleInOneCount: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Hole in one count must be between 0 and 1000'
  })),
  statsTotalAttempted: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 100000,
    errorMessage: 'Total attempted must be between 0 and 100,000'
  })),
  
  // Badge filters
  statsSpeedKing: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Speed King count must be between 0 and 1000'
  })),
  statsPuttMaster: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Putt Master count must be between 0 and 1000'
  })),
  statsPerfectRound: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Perfect Round count must be between 0 and 1000'
  })),
  statsSharpShooter: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Sharp Shooter count must be between 0 and 1000'
  })),
  statsRecoveryMaster: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Recovery Master count must be between 0 and 1000'
  })),
  
  // Earnings filters
  earningsRanking: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 1000000,
    errorMessage: 'Earnings ranking must be between 1 and 1,000,000'
  })),
  earningsCashEarned: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 999999999,
    errorMessage: 'Cash earned must be between 0 and 999,999,999'
  })),
  earningsCoinsEarned: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 999999999,
    errorMessage: 'Coins earned must be between 0 and 999,999,999'
  })),
  
  // Career filters
  careerXP: Type.Optional(Type.Union([
    Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Career XP must be between 0 and 999,999,999'
    }),
    Type.Object({
      $gte: Type.Optional(Type.Number({ minimum: 0, maximum: 999999999 })),
      $lte: Type.Optional(Type.Number({ minimum: 0, maximum: 999999999 })),
      $gt: Type.Optional(Type.Number({ minimum: 0, maximum: 999999999 })),
      $lt: Type.Optional(Type.Number({ minimum: 0, maximum: 999999999 }))
    }, { additionalProperties: false })
  ])),
  careerLevel: Type.Optional(Type.Union([
    Type.Number({ 
      minimum: 1,
      maximum: 1000,
      errorMessage: 'Career level must be between 1 and 1000'
    }),
    Type.Object({
      $gte: Type.Optional(Type.Number({ minimum: 1, maximum: 1000 })),
      $lte: Type.Optional(Type.Number({ minimum: 1, maximum: 1000 })),
      $gt: Type.Optional(Type.Number({ minimum: 1, maximum: 1000 })),
      $lt: Type.Optional(Type.Number({ minimum: 1, maximum: 1000 }))
    }, { additionalProperties: false })
  ])),
  careerLeague: Type.Optional(Type.Number({ 
    minimum: 1,
    maximum: 100,
    errorMessage: 'Career league must be between 1 and 100'
  })),
  
  // Player Rating Data filters
  mou: Type.Optional(Type.Union([
    Type.Number({ 
      minimum: -999999999,
      maximum: 999999999,
      errorMessage: 'MOU must be between -999,999,999 and 999,999,999'
    }),
    Type.Object({
      $gte: Type.Optional(Type.Number({ minimum: -999999999, maximum: 999999999 })),
      $lte: Type.Optional(Type.Number({ minimum: -999999999, maximum: 999999999 })),
      $gt: Type.Optional(Type.Number({ minimum: -999999999, maximum: 999999999 })),
      $lt: Type.Optional(Type.Number({ minimum: -999999999, maximum: 999999999 }))
    }, { additionalProperties: false })
  ])),
  
  // Cash Deposit filters
  cashDeposit: Type.Optional(Type.Union([
    Type.Number({ 
      minimum: 0,
      maximum: 999999999,
      errorMessage: 'Cash Deposit must be between 0 and 999,999,999'
    }),
    Type.Object({
      $gte: Type.Optional(Type.Number({ minimum: 0, maximum: 999999999 })),
      $lte: Type.Optional(Type.Number({ minimum: 0, maximum: 999999999 })),
      $gt: Type.Optional(Type.Number({ minimum: 0, maximum: 999999999 })),
      $lt: Type.Optional(Type.Number({ minimum: 0, maximum: 999999999 }))
    }, { additionalProperties: false })
  ])),
  
  // Avatar filters
  avatarType: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 100,
    errorMessage: 'Avatar type must be between 0 and 100'
  })),
  avatarIndex: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 1000,
    errorMessage: 'Avatar index must be between 0 and 1000'
  })),
  
  // Wallet filters
  walletCoins: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 999999999,
    errorMessage: 'Wallet coins must be between 0 and 999,999,999'
  })),
  walletBonusCash: Type.Optional(Type.Number({ 
    minimum: 0,
    maximum: 999999999,
    errorMessage: 'Wallet bonus cash must be between 0 and 999,999,999'
  })),
  
  // Date range filters
  createTimeFrom: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Create time from must be a valid date'
  })),
  createTimeTo: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Create time to must be a valid date'
  })),
  updateTimeFrom: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Update time from must be a valid date'
  })),
  updateTimeTo: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'Update time to must be a valid date'
  }))
}, {
  additionalProperties: false
});

export type PlayerQuery = Static<typeof playerQuerySchema>;

// Compile all validators
export const playerUpdateValidator = ajv.compile(playerUpdateSchema);
export const playerQueryValidator = ajv.compile(playerQuerySchema);

// Changelog Query Schema for GET /players/:id/history and GET /changelogs
export const changelogQuerySchema = Type.Object({
  limit: Type.Optional(Type.Number({ 
    minimum: 1, 
    maximum: 1000,
    default: 50,
    errorMessage: 'Limit must be between 1 and 1000'
  })),
  skip: Type.Optional(Type.Number({ 
    minimum: 0,
    errorMessage: 'Skip must be 0 or greater'
  })),
  from_date: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'From date must be a valid date'
  })),
  to_date: Type.Optional(Type.String({ 
    format: 'date-time',
    errorMessage: 'To date must be a valid date'
  })),
  sort: Type.Optional(Type.Object({
    field: Type.Literal('modified_at', {
      errorMessage: 'Sort field must be modified_at'
    }),
    order: Type.Union([
      Type.Literal('asc'),
      Type.Literal('desc')
    ], {
      errorMessage: 'Sort order must be asc or desc'
    })
  }, {
    additionalProperties: false
  }))
}, {
  additionalProperties: false
});

export type ChangelogQuery = Static<typeof changelogQuerySchema>;

// Compile changelog validator
export const changelogQueryValidator = ajv.compile(changelogQuerySchema); 