import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000/api';

// Test colors
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  section: (msg) => console.log(`\n${colors.cyan}${'='.repeat(60)}\n${msg}\n${'='.repeat(60)}${colors.reset}\n`)
};

// Test user credentials
const testUser = {
  email: 'john.doe@company.com',
  password: 'password123'
};

let authToken = null;
let userId = null;
let employeeId = null;

// Test 1: MFA Reset with CAPTCHA
async function testMfaCaptchaReset() {
  log.section('TEST 1: MFA Reset with CAPTCHA');
  
  try {
    // Step 1: Login to get user info
    log.info('Step 1: Logging in...');
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    
    const loginData = await loginRes.json();
    
    if (!loginRes.ok) {
      log.error(`Login failed: ${loginData.message}`);
      return false;
    }
    
    userId = loginData.user.id;
    log.success(`Logged in as ${loginData.user.name}`);
    log.info(`User ID: ${userId}`);
    log.info(`MFA Setup: ${loginData.user.isMfaSetup}`);
    
    // Step 2: Setup MFA if not already setup
    if (!loginData.user.isMfaSetup) {
      log.info('Step 2: Setting up MFA...');
      const mfaSetupRes = await fetch(`${API_URL}/auth/mfa/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      });
      
      const mfaSetupData = await mfaSetupRes.json();
      
      if (!mfaSetupRes.ok) {
        log.error(`MFA setup failed: ${mfaSetupData.message}`);
        return false;
      }
      
      log.success('MFA setup initiated');
      
      // Verify with dev bypass code
      const mfaVerifyRes = await fetch(`${API_URL}/auth/mfa/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId, 
          token: '123456',
          isSetup: true 
        })
      });
      
      const mfaVerifyData = await mfaVerifyRes.json();
      
      if (!mfaVerifyRes.ok) {
        log.error(`MFA verification failed: ${mfaVerifyData.message}`);
        return false;
      }
      
      authToken = mfaVerifyData.token;
      log.success('MFA setup completed');
    } else {
      // Just verify MFA to get token
      const mfaVerifyRes = await fetch(`${API_URL}/auth/mfa/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId, 
          token: '123456',
          isSetup: false 
        })
      });
      
      const mfaVerifyData = await mfaVerifyRes.json();
      authToken = mfaVerifyData.token;
      log.success('MFA verified');
    }
    
    // Step 3: Test CAPTCHA-based MFA reset
    log.info('Step 3: Testing CAPTCHA-based MFA reset...');
    const resetRes = await fetch(`${API_URL}/auth/mfa/reset-with-captcha`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: testUser.email,
        captchaAnswer: 'ABC123' // Simulated CAPTCHA answer
      })
    });
    
    const resetData = await resetRes.json();
    
    if (!resetRes.ok) {
      log.error(`MFA reset failed: ${resetData.message}`);
      return false;
    }
    
    if (resetData.success) {
      log.success('MFA reset with CAPTCHA successful!');
      log.info('User can now login and setup MFA again');
      return true;
    } else {
      log.error('MFA reset did not return success flag');
      return false;
    }
    
  } catch (error) {
    log.error(`Test failed with error: ${error.message}`);
    return false;
  }
}

// Test 2: Leave Request Creation and History
async function testLeaveHistory() {
  log.section('TEST 2: Leave Request Creation and History');
  
  try {
    // Step 1: Login and get auth token
    log.info('Step 1: Logging in...');
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testUser)
    });
    
    const loginData = await loginRes.json();
    userId = loginData.user.id;
    
    // Verify MFA to get token
    const mfaVerifyRes = await fetch(`${API_URL}/auth/mfa/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        userId, 
        token: '123456',
        isSetup: false 
      })
    });
    
    const mfaVerifyData = await mfaVerifyRes.json();
    authToken = mfaVerifyData.token;
    log.success(`Authenticated as ${loginData.user.name}`);
    
    // Step 2: Get employee record
    log.info('Step 2: Fetching employee record...');
    const employeesRes = await fetch(`${API_URL}/employees`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    
    const employees = await employeesRes.json();
    const currentEmployee = employees.find(emp => emp.email === testUser.email);
    
    if (!currentEmployee) {
      log.error('Employee record not found');
      return false;
    }
    
    employeeId = currentEmployee.id || currentEmployee._id;
    log.success(`Found employee record: ${currentEmployee.name}`);
    log.info(`Employee ID: ${employeeId}`);
    
    // Step 3: Get current leave requests count
    log.info('Step 3: Checking current leave requests...');
    const leavesBeforeRes = await fetch(`${API_URL}/leaves?employeeId=${employeeId}`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    
    const leavesBefore = await leavesBeforeRes.json();
    const countBefore = leavesBefore.length;
    log.info(`Current leave requests: ${countBefore}`);
    
    // Step 4: Create a new leave request
    log.info('Step 4: Creating new leave request...');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 2);
    
    const leaveRequest = {
      employeeId: employeeId,
      employeeName: currentEmployee.name,
      leaveType: 'Annual',
      startDate: tomorrow.toISOString().split('T')[0],
      endDate: dayAfter.toISOString().split('T')[0],
      reason: 'Test leave request for verification'
    };
    
    const createRes = await fetch(`${API_URL}/leaves`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${authToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(leaveRequest)
    });
    
    const createdLeave = await createRes.json();
    
    if (!createRes.ok) {
      log.error(`Failed to create leave request: ${createdLeave.message}`);
      return false;
    }
    
    log.success('Leave request created successfully!');
    log.info(`Leave ID: ${createdLeave.id || createdLeave._id}`);
    log.info(`Status: ${createdLeave.status}`);
    log.info(`Days: ${createdLeave.days}`);
    
    // Step 5: Verify leave appears in history
    log.info('Step 5: Verifying leave appears in history...');
    
    // Wait a moment for database to sync
    await new Promise(resolve => setTimeout(resolve, 500));
    
    const leavesAfterRes = await fetch(`${API_URL}/leaves?employeeId=${employeeId}`, {
      headers: { 'Authorization': `Bearer ${authToken}` }
    });
    
    const leavesAfter = await leavesAfterRes.json();
    const countAfter = leavesAfter.length;
    
    log.info(`Leave requests after creation: ${countAfter}`);
    
    if (countAfter > countBefore) {
      log.success('✅ Leave request appears in history!');
      
      // Find the newly created leave
      const newLeave = leavesAfter.find(l => 
        (l.id === createdLeave.id || l._id === createdLeave._id) ||
        l.reason === 'Test leave request for verification'
      );
      
      if (newLeave) {
        log.success('Found the newly created leave in history:');
        log.info(`  - Type: ${newLeave.leaveType}`);
        log.info(`  - Status: ${newLeave.status}`);
        log.info(`  - Days: ${newLeave.days}`);
        log.info(`  - Employee ID: ${newLeave.employeeId}`);
        return true;
      } else {
        log.warning('Leave count increased but could not find specific leave');
        return true;
      }
    } else {
      log.error('Leave request NOT appearing in history!');
      log.error(`Expected ${countBefore + 1} leaves, got ${countAfter}`);
      return false;
    }
    
  } catch (error) {
    log.error(`Test failed with error: ${error.message}`);
    console.error(error);
    return false;
  }
}

// Run all tests
async function runTests() {
  console.log('\n');
  log.section('🧪 TESTING MFA CAPTCHA AND LEAVE HISTORY FIXES');
  
  const test1Result = await testMfaCaptchaReset();
  const test2Result = await testLeaveHistory();
  
  log.section('📊 TEST RESULTS SUMMARY');
  
  console.log(`Test 1 - MFA Reset with CAPTCHA: ${test1Result ? colors.green + 'PASSED ✅' : colors.red + 'FAILED ❌'}${colors.reset}`);
  console.log(`Test 2 - Leave History Update: ${test2Result ? colors.green + 'PASSED ✅' : colors.red + 'FAILED ❌'}${colors.reset}`);
  
  const allPassed = test1Result && test2Result;
  
  console.log('\n' + '='.repeat(60));
  if (allPassed) {
    log.success('🎉 ALL TESTS PASSED! Both fixes are working correctly.');
  } else {
    log.error('❌ SOME TESTS FAILED. Please review the output above.');
  }
  console.log('='.repeat(60) + '\n');
  
  process.exit(allPassed ? 0 : 1);
}

// Run tests
runTests().catch(error => {
  log.error(`Fatal error: ${error.message}`);
  console.error(error);
  process.exit(1);
});
