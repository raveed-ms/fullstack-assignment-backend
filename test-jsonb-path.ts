import { createPlayerDb } from './src/shared/config/database';

async function testJsonbPath() {
  try {
    console.log('🔍 Testing JSONB Path for Cash Deposit...\n');
    
    const playerDb = createPlayerDb();
    console.log('✅ Database connection established');
    
    // The users we know have high cash deposits
    const highCashUserIds = [
      '69633ba5-f4f1-4ce1-ae67-cf882c2db1a7', // Should have 76500
      '7a639a12-2b7f-4b09-b400-db8e4aac921f', // Should have 50000
      'b3792e52-ce2c-4ef6-b90f-4540d9121ad8'  // Should have 26500
    ];
    
    // Test 1: Test the exact path the repository is using
    console.log('\n🔍 Test 1: Test the exact path the repository is using');
    console.log('Path: storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\'');
    
    for (const userId of highCashUserIds) {
      const result = await playerDb
        .select(
          'user_id',
          playerDb.raw('COALESCE(storage_cash.value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\') as cash_deposit_repo_path')
        )
        .from('storage as storage_cash')
        .where('storage_cash.user_id', userId)
        .where('storage_cash.collection', 'UserState')
        .where('storage_cash.key', 'UserStats')
        .first();
      
      if (result) {
        console.log(`✅ User ${userId}: Repository path = ${result.cash_deposit_repo_path}`);
      } else {
        console.log(`❌ User ${userId}: No storage record found`);
      }
    }
    
    // Test 2: Test the working path from our direct query
    console.log('\n✅ Test 2: Test the working path from our direct query');
    console.log('Path: value->\'UsersCurrencyStatsData\'->\'CashDeposit\'');
    
    for (const userId of highCashUserIds) {
      const result = await playerDb
        .select(
          'user_id',
          playerDb.raw('value->\'UsersCurrencyStatsData\'->\'CashDeposit\' as cash_deposit_working_path')
        )
        .from('storage')
        .where('user_id', userId)
        .where('collection', 'UserState')
        .where('key', 'UserStats')
        .first();
      
      if (result) {
        console.log(`✅ User ${userId}: Working path = ${result.cash_deposit_working_path}`);
      } else {
        console.log(`❌ User ${userId}: No storage record found`);
      }
    }
    
    // Test 3: Test different JSONB operators
    console.log('\n🔧 Test 3: Test different JSONB operators');
    
    for (const userId of highCashUserIds) {
      const result = await playerDb
        .select(
          'user_id',
          playerDb.raw('value->\'UsersCurrencyStatsData\' as currency_data'),
          playerDb.raw('value->\'UsersCurrencyStatsData\'->\'CashDeposit\' as cash_deposit_arrow'),
          playerDb.raw('value->\'UsersCurrencyStatsData\'->>\'CashDeposit\' as cash_deposit_arrow_arrow'),
          playerDb.raw('COALESCE(value->\'UsersCurrencyStatsData\'->\'CashDeposit\', \'0\') as cash_deposit_coalesce_arrow'),
          playerDb.raw('COALESCE(value->\'UsersCurrencyStatsData\'->>\'CashDeposit\', \'0\') as cash_deposit_coalesce_arrow_arrow')
        )
        .from('storage')
        .where('user_id', userId)
        .where('collection', 'UserState')
        .where('key', 'UserStats')
        .first();
      
      if (result) {
        console.log(`\nUser ${userId}:`);
        console.log(`  Currency Data: ${JSON.stringify(result.currency_data)}`);
        console.log(`  -> operator: ${result.cash_deposit_arrow}`);
        console.log(`  ->> operator: ${result.cash_deposit_arrow_arrow}`);
        console.log(`  COALESCE + ->: ${result.cash_deposit_coalesce_arrow}`);
        console.log(`  COALESCE + ->>: ${result.cash_deposit_coalesce_arrow_arrow}`);
      }
    }
    
    console.log('\n✅ JSONB path test completed!');
    
  } catch (error: any) {
    console.error('❌ JSONB path test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run the test
testJsonbPath();
