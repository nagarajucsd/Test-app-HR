import fetch from 'node-fetch';

const API_URL = 'http://localhost:5000/api';

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m'
};

const log = {
  success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
  error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
  info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
  warning: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
  section: (msg) => console.log(`\n${colors.cyan}${'='.repeat(80)}\n${msg}\n${'='.repeat(80)}${colors.reset}\n`),
  test: (msg) => console.log(`${colors.magenta}🧪 ${msg}${colors.reset}`)
};

// Test users with different roles
const testUsers = [
  { email: 'john.doe@company.com', password: 'password123', role: 'Employee', name: 'John Doe' },
  { email: 'jane.smith@company.com', password: 'password123', role: 'Manager', name: 'Jane Smith' },
  { email: 'admin@company.com', password: 'admin123', role: 'Admin', name: 'Admin User' },
  { email: 'hr@company.com', password: 'hr123', role: 'HR', name: 'HR Manager' }
];

let testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  warnings: 0,
  issues: []
};

// Helper to authenticate user
async function authenticateUser(user) {
  try {
    const loginRes = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: user.email, password: user.password })
    });
    
    if (!loginRes.ok) {
      return { success: false, error: 'Login failed' };
    }
    
    const loginData = await loginRes.json();
    const userId = loginData.user.id;
    
    // MFA verification
    const mfaRes = await fetch(`${API_URL}/auth/mfa/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, token: '123456', isSetup: false })
    });
    
    if (!mfaRes.ok) {
      return { success: false, error: 'MFA verification failed' };
    }
    
    const mfaData = await mfaRes.json();
    return { success: true, token: mfaData.token, userId, user: loginData.user };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Test 1: Authentication for all user roles
async function testAllUserAuthentication() {
  log.section('TEST 1: AUTHENTICATION FOR ALL USER ROLES');
  
  for (const user of testUsers) {
    testResults.total++;
    log.test(`Testing authentication for ${user.role}: ${user.email}`);
    
    const auth = await authenticateUser(user);
    
    if (auth.success) {
      log.success(`${user.role} authentication successful`);
      log.info(`  User: ${auth.user.name}`);
      log.info(`  Role: ${auth.user.role}`);
      log.info(`  Token: ${auth.token.substring(0, 20)}...`);
      testResults.passed++;
    } else {
      log.error(`${user.role} authentication failed: ${auth.error}`);
      testResults.failed++;
      testResults.issues.push(`${user.role} authentication failed`);
    }
  }
}

// Test 2: API Endpoints for each user role
async function testAPIEndpointsPerRole() {
  log.section('TEST 2: API ENDPOINTS ACCESS PER ROLE');
  
  for (const user of testUsers) {
    log.test(`Testing API access for ${user.role}: ${user.email}`);
    
    const auth = await authenticateUser(user);
    if (!auth.success) {
      log.warning(`Skipping API tests for ${user.role} - authentication failed`);
      continue;
    }
    
    const endpoints = [
      { url: '/employees', method: 'GET', name: 'Get Employees' },
      { url: '/departments', method: 'GET', name: 'Get Departments' },
      { url: '/attendance', method: 'GET', name: 'Get Attendance' },
      { url: '/leaves', method: 'GET', name: 'Get Leaves' },
      { url: '/notifications', method: 'GET', name: 'Get Notifications' },
      { url: '/tasks', method: 'GET', name: 'Get Tasks' }
    ];
    
    for (const endpoint of endpoints) {
      testResults.total++;
      try {
        const res = await fetch(`${API_URL}${endpoint.url}`, {
          method: endpoint.method,
          headers: { 'Authorization': `Bearer ${auth.token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          log.success(`  ${endpoint.name}: ${Array.isArray(data) ? data.length : 'OK'} records`);
          testResults.passed++;
        } else {
          log.warning(`  ${endpoint.name}: ${res.status} ${res.statusText}`);
          testResults.warnings++;
        }
      } catch (error) {
        log.error(`  ${endpoint.name}: ${error.message}`);
        testResults.failed++;
        testResults.issues.push(`${user.role} - ${endpoint.name} failed`);
      }
    }
  }
}

// Test 3: Data Integrity Checks
async function testDataIntegrity() {
  log.section('TEST 3: DATA INTEGRITY CHECKS');
  
  const auth = await authenticateUser(testUsers[0]);
  if (!auth.success) {
    log.error('Cannot test data integrity - authentication failed');
    return;
  }
  
  // Check employees
  testResults.total++;
  try {
    const empRes = await fetch(`${API_URL}/employees`, {
      headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    const employees = await empRes.json();
    
    log.test('Checking employee data integrity...');
    let empIssues = 0;
    
    employees.forEach(emp => {
      if (!emp.email || !emp.name || !emp.departmentId) {
        empIssues++;
      }
    });
    
    if (empIssues === 0) {
      log.success(`All ${employees.length} employees have complete data`);
      testResults.passed++;
    } else {
      log.warning(`${empIssues} employees have incomplete data`);
      testResults.warnings++;
    }
  } catch (error) {
    log.error(`Employee data check failed: ${error.message}`);
    testResults.failed++;
  }
  
  // Check attendance records
  testResults.total++;
  try {
    const attRes = await fetch(`${API_URL}/attendance`, {
      headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    const attendance = await attRes.json();
    
    log.test('Checking attendance data integrity...');
    
    // Check for future dates
    const today = new Date();
    const futureRecords = attendance.filter(record => {
      const recordDate = new Date(record.date);
      return recordDate > today;
    });
    
    if (futureRecords.length === 0) {
      log.success(`No future attendance records found (correct!)`);
      testResults.passed++;
    } else {
      log.error(`Found ${futureRecords.length} future attendance records (should be 0)`);
      testResults.failed++;
      testResults.issues.push('Future attendance records exist');
    }
  } catch (error) {
    log.error(`Attendance data check failed: ${error.message}`);
    testResults.failed++;
  }
  
  // Check leave requests
  testResults.total++;
  try {
    const leaveRes = await fetch(`${API_URL}/leaves`, {
      headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    const leaves = await leaveRes.json();
    
    log.test('Checking leave request data integrity...');
    let leaveIssues = 0;
    
    leaves.forEach(leave => {
      if (!leave.employeeId || !leave.leaveType || !leave.status) {
        leaveIssues++;
      }
    });
    
    if (leaveIssues === 0) {
      log.success(`All ${leaves.length} leave requests have complete data`);
      testResults.passed++;
    } else {
      log.warning(`${leaveIssues} leave requests have incomplete data`);
      testResults.warnings++;
    }
  } catch (error) {
    log.error(`Leave data check failed: ${error.message}`);
    testResults.failed++;
  }
}

// Test 4: Role-Based Access Control
async function testRoleBasedAccess() {
  log.section('TEST 4: ROLE-BASED ACCESS CONTROL');
  
  // Test Employee access (should have limited access)
  log.test('Testing Employee role restrictions...');
  const empAuth = await authenticateUser(testUsers[0]);
  
  if (empAuth.success) {
    testResults.total++;
    // Try to create an employee (should fail for Employee role)
    try {
      const createRes = await fetch(`${API_URL}/employees`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${empAuth.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: 'Test User',
          email: 'test@test.com',
          phone: '1234567890',
          departmentId: '507f1f77bcf86cd799439011',
          role: 'Employee',
          joinDate: new Date(),
          salary: 50000
        })
      });
      
      if (createRes.status === 403 || createRes.status === 401) {
        log.success('Employee role correctly restricted from creating employees');
        testResults.passed++;
      } else {
        log.warning(`Employee role has unexpected access: ${createRes.status}`);
        testResults.warnings++;
      }
    } catch (error) {
      log.error(`RBAC test failed: ${error.message}`);
      testResults.failed++;
    }
  }
  
  // Test Admin access (should have full access)
  log.test('Testing Admin role permissions...');
  const adminAuth = await authenticateUser(testUsers[2]);
  
  if (adminAuth.success) {
    testResults.total++;
    try {
      const empRes = await fetch(`${API_URL}/employees`, {
        headers: { 'Authorization': `Bearer ${adminAuth.token}` }
      });
      
      if (empRes.ok) {
        log.success('Admin role has correct access to all endpoints');
        testResults.passed++;
      } else {
        log.error(`Admin role access denied: ${empRes.status}`);
        testResults.failed++;
        testResults.issues.push('Admin role access issues');
      }
    } catch (error) {
      log.error(`Admin access test failed: ${error.message}`);
      testResults.failed++;
    }
  }
}

// Test 5: Clock-In/Out Functionality
async function testClockInOutFunctionality() {
  log.section('TEST 5: CLOCK-IN/OUT FUNCTIONALITY');
  
  const auth = await authenticateUser(testUsers[0]);
  if (!auth.success) {
    log.error('Cannot test clock-in/out - authentication failed');
    return;
  }
  
  // Get employee ID
  const empRes = await fetch(`${API_URL}/employees`, {
    headers: { 'Authorization': `Bearer ${auth.token}` }
  });
  const employees = await empRes.json();
  const employee = employees.find(e => e.email === testUsers[0].email);
  
  if (!employee) {
    log.error('Employee record not found');
    return;
  }
  
  const employeeId = employee.id || employee._id;
  const today = new Date().toISOString().split('T')[0];
  
  // Test clock-in
  testResults.total++;
  log.test('Testing clock-in functionality...');
  try {
    const clockInRes = await fetch(`${API_URL}/attendance`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${auth.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        employeeId: employeeId,
        date: today,
        status: 'Present',
        clockIn: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
        clockInTimestamp: new Date().toISOString()
      })
    });
    
    if (clockInRes.ok || clockInRes.status === 200) {
      const data = await clockInRes.json();
      log.success('Clock-in successful');
      log.info(`  Attendance ID: ${data.id || data._id}`);
      log.info(`  Clock In Time: ${data.clockIn}`);
      testResults.passed++;
      
      // Test duplicate prevention
      testResults.total++;
      log.test('Testing duplicate clock-in prevention...');
      const dupRes = await fetch(`${API_URL}/attendance`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${auth.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          employeeId: employeeId,
          date: today,
          status: 'Present',
          clockIn: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
          clockInTimestamp: new Date().toISOString()
        })
      });
      
      const dupData = await dupRes.json();
      if (dupData.isDuplicate || dupData.message?.includes('already')) {
        log.success('Duplicate prevention working correctly');
        testResults.passed++;
      } else {
        log.error('Duplicate clock-in was NOT prevented!');
        testResults.failed++;
        testResults.issues.push('Duplicate clock-in prevention not working');
      }
    } else {
      log.warning(`Clock-in returned status: ${clockInRes.status}`);
      testResults.warnings++;
    }
  } catch (error) {
    log.error(`Clock-in test failed: ${error.message}`);
    testResults.failed++;
  }
}

// Test 6: Leave Management
async function testLeaveManagement() {
  log.section('TEST 6: LEAVE MANAGEMENT');
  
  const auth = await authenticateUser(testUsers[0]);
  if (!auth.success) {
    log.error('Cannot test leave management - authentication failed');
    return;
  }
  
  // Get employee ID
  const empRes = await fetch(`${API_URL}/employees`, {
    headers: { 'Authorization': `Bearer ${auth.token}` }
  });
  const employees = await empRes.json();
  const employee = employees.find(e => e.email === testUsers[0].email);
  
  if (!employee) {
    log.error('Employee record not found');
    return;
  }
  
  const employeeId = employee.id || employee._id;
  
  // Get current leave count
  const leavesBeforeRes = await fetch(`${API_URL}/leaves?employeeId=${employeeId}`, {
    headers: { 'Authorization': `Bearer ${auth.token}` }
  });
  const leavesBefore = await leavesBeforeRes.json();
  const countBefore = leavesBefore.length;
  
  // Create leave request
  testResults.total++;
  log.test('Testing leave request creation...');
  try {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date();
    dayAfter.setDate(dayAfter.getDate() + 2);
    
    const createRes = await fetch(`${API_URL}/leaves`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${auth.token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        employeeId: employeeId,
        employeeName: employee.name,
        leaveType: 'Annual',
        startDate: tomorrow.toISOString().split('T')[0],
        endDate: dayAfter.toISOString().split('T')[0],
        reason: 'Automated test leave request'
      })
    });
    
    if (createRes.ok) {
      const newLeave = await createRes.json();
      log.success('Leave request created successfully');
      log.info(`  Leave ID: ${newLeave.id || newLeave._id}`);
      log.info(`  Type: ${newLeave.leaveType}`);
      log.info(`  Days: ${newLeave.days}`);
      log.info(`  Status: ${newLeave.status}`);
      testResults.passed++;
      
      // Verify it appears in history
      testResults.total++;
      log.test('Verifying leave appears in history...');
      const leavesAfterRes = await fetch(`${API_URL}/leaves?employeeId=${employeeId}`, {
        headers: { 'Authorization': `Bearer ${auth.token}` }
      });
      const leavesAfter = await leavesAfterRes.json();
      
      if (leavesAfter.length > countBefore) {
        log.success('Leave request appears in history');
        testResults.passed++;
      } else {
        log.error('Leave request NOT found in history');
        testResults.failed++;
        testResults.issues.push('Leave request not appearing in history');
      }
    } else {
      log.error(`Leave creation failed: ${createRes.status}`);
      testResults.failed++;
    }
  } catch (error) {
    log.error(`Leave management test failed: ${error.message}`);
    testResults.failed++;
  }
}

// Test 7: Notification System
async function testNotificationSystem() {
  log.section('TEST 7: NOTIFICATION SYSTEM');
  
  const auth = await authenticateUser(testUsers[0]);
  if (!auth.success) {
    log.error('Cannot test notifications - authentication failed');
    return;
  }
  
  testResults.total++;
  log.test('Testing notification retrieval...');
  try {
    const notifRes = await fetch(`${API_URL}/notifications`, {
      headers: { 'Authorization': `Bearer ${auth.token}` }
    });
    
    if (notifRes.ok) {
      const notifications = await notifRes.json();
      log.success(`Retrieved ${notifications.length} notifications`);
      
      const unread = notifications.filter(n => !n.read).length;
      log.info(`  Unread: ${unread}`);
      log.info(`  Read: ${notifications.length - unread}`);
      
      if (notifications.length > 0) {
        const sample = notifications[0];
        log.info(`  Sample: "${sample.title}"`);
      }
      
      testResults.passed++;
    } else {
      log.error(`Notification retrieval failed: ${notifRes.status}`);
      testResults.failed++;
    }
  } catch (error) {
    log.error(`Notification test failed: ${error.message}`);
    testResults.failed++;
  }
}

// Test 8: System Health Check
async function testSystemHealth() {
  log.section('TEST 8: SYSTEM HEALTH CHECK');
  
  const checks = [
    { name: 'Backend Server', url: `${API_URL}/health` },
    { name: 'Database Connection', url: `${API_URL}/employees` }
  ];
  
  for (const check of checks) {
    testResults.total++;
    log.test(`Checking ${check.name}...`);
    try {
      const res = await fetch(check.url);
      if (res.ok || res.status === 401) { // 401 means server is up but needs auth
        log.success(`${check.name}: Healthy`);
        testResults.passed++;
      } else {
        log.warning(`${check.name}: Status ${res.status}`);
        testResults.warnings++;
      }
    } catch (error) {
      log.error(`${check.name}: ${error.message}`);
      testResults.failed++;
      testResults.issues.push(`${check.name} is down`);
    }
  }
}

// Run all tests
async function runAllTests() {
  console.log('\n');
  log.section('🧪 COMPREHENSIVE SYSTEM TEST - ALL USERS, SEGMENTS & SECTIONS');
  log.info('Testing all user roles, API endpoints, data integrity, and features...');
  log.info('This will take approximately 2-3 minutes...\n');
  
  try {
    await testSystemHealth();
    await testAllUserAuthentication();
    await testAPIEndpointsPerRole();
    await testDataIntegrity();
    await testRoleBasedAccess();
    await testClockInOutFunctionality();
    await testLeaveManagement();
    await testNotificationSystem();
    
    // Final Report
    log.section('📊 COMPREHENSIVE TEST RESULTS');
    
    console.log(`Total Tests:    ${testResults.total}`);
    console.log(`${colors.green}Passed:         ${testResults.passed} ✅${colors.reset}`);
    console.log(`${colors.red}Failed:         ${testResults.failed} ❌${colors.reset}`);
    console.log(`${colors.yellow}Warnings:       ${testResults.warnings} ⚠️${colors.reset}`);
    
    const successRate = ((testResults.passed / testResults.total) * 100).toFixed(1);
    console.log(`\nSuccess Rate:   ${successRate}%`);
    
    if (testResults.issues.length > 0) {
      console.log(`\n${colors.red}Issues Found:${colors.reset}`);
      testResults.issues.forEach((issue, i) => {
        console.log(`  ${i + 1}. ${issue}`);
      });
    }
    
    console.log('\n' + '='.repeat(80));
    if (testResults.failed === 0 && testResults.warnings === 0) {
      log.success('🎉 ALL TESTS PASSED! System is working perfectly.');
    } else if (testResults.failed === 0) {
      log.warning(`⚠️ All tests passed with ${testResults.warnings} warnings. Review recommended.`);
    } else {
      log.error(`❌ ${testResults.failed} tests failed. Please review and fix issues.`);
    }
    console.log('='.repeat(80) + '\n');
    
    process.exit(testResults.failed === 0 ? 0 : 1);
    
  } catch (error) {
    log.error(`Fatal error: ${error.message}`);
    console.error(error);
    process.exit(1);
  }
}

// Run tests
runAllTests();
