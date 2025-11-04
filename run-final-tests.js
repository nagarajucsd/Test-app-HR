/**
 * Final Comprehensive Automated Test Suite
 * 
 * This script tests the application from both user and client perspectives
 * Run before final submission to ensure everything works correctly
 */

const axios = require('axios');
const fs = require('fs');

const API_URL = 'http://localhost:5000/api';
const FRONTEND_URL = 'http://localhost:5173';

// Test credentials
const TEST_USERS = {
  admin: { email: 'admin@hrms.com', password: 'password123', mfaCode: '123456' },
  hr: { email: 'hr@hrms.com', password: 'password123', mfaCode: '123456' },
  manager: { email: 'manager@hrms.com', password: 'password123', mfaCode: '123456' },
  employee: { email: 'employee@hrms.com', password: 'password123', mfaCode: '123456' }
};

let testResults = {
  total: 0,
  passed: 0,
  failed: 0,
  errors: []
};

// Helper functions
function logTest(category, test, status, message = '') {
  testResults.total++;
  const icon = status ? '✅' : '❌';
  const statusText = status ? 'PASS' : 'FAIL';
  
  console.log(`${icon} [${category}] ${test}: ${statusText}`);
  if (message) console.log(`   ${message}`);
  
  if (status) {
    testResults.passed++;
  } else {
    testResults.failed++;
    testResults.errors.push({ category, test, message });
  }
}

async function login(credentials) {
  try {
    // Step 1: Login
    const loginRes = await axios.post(`${API_URL}/auth/login`, {
      email: credentials.email,
      password: credentials.password
    });
    
    const { token: tempToken, user } = loginRes.data;
    
    // Step 2: Verify MFA
    const mfaRes = await axios.post(`${API_URL}/auth/verify-mfa`, {
      userId: user.id,
      code: credentials.mfaCode
    }, {
      headers: { Authorization: `Bearer ${tempToken}` }
    });
    
    return { token: mfaRes.data.token, user: mfaRes.data.user };
  } catch (error) {
    throw new Error(error.response?.data?.message || error.message);
  }
}

// Test Categories

async function testAuthentication() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  1. AUTHENTICATION & SECURITY TESTS                  ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  // Test 1.1: API Health Check
  try {
    const response = await axios.get(`${API_URL}/health`);
    logTest('Auth', 'API Health Check', response.status === 200);
  } catch (error) {
    logTest('Auth', 'API Health Check', false, error.message);
  }

  // Test 1.2: Login with valid credentials
  try {
    const auth = await login(TEST_USERS.employee);
    logTest('Auth', 'Login with valid credentials', !!auth.token);
  } catch (error) {
    logTest('Auth', 'Login with valid credentials', false, error.message);
  }

  // Test 1.3: Login with invalid credentials
  try {
    await axios.post(`${API_URL}/auth/login`, {
      email: 'wrong@example.com',
      password: 'wrongpassword'
    });
    logTest('Auth', 'Reject invalid credentials', false, 'Should have failed');
  } catch (error) {
    logTest('Auth', 'Reject invalid credentials', error.response?.status === 401);
  }

  // Test 1.4: MFA bypass code works
  try {
    const auth = await login(TEST_USERS.admin);
    logTest('Auth', 'MFA bypass code (123456)', !!auth.token);
  } catch (error) {
    logTest('Auth', 'MFA bypass code (123456)', false, error.message);
  }

  // Test 1.5: All user roles can login
  for (const [role, creds] of Object.entries(TEST_USERS)) {
    try {
      const auth = await login(creds);
      logTest('Auth', `${role} role login`, !!auth.token && auth.user.role);
    } catch (error) {
      logTest('Auth', `${role} role login`, false, error.message);
    }
  }
}

async function testEmployeeManagement() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  2. EMPLOYEE MANAGEMENT TESTS                        ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  try {
    const auth = await login(TEST_USERS.admin);
    const headers = { Authorization: `Bearer ${auth.token}` };

    // Test 2.1: Get all employees
    const employeesRes = await axios.get(`${API_URL}/employees`, { headers });
    logTest('Employees', 'Get all employees', employeesRes.data.length > 0);

    // Test 2.2: Employee data structure
    const employee = employeesRes.data[0];
    const hasRequiredFields = employee.name && employee.email && employee.role;
    logTest('Employees', 'Employee data structure', hasRequiredFields);

    // Test 2.3: Create employee
    const newEmployee = {
      name: 'Test Employee',
      email: `test${Date.now()}@example.com`,
      phone: '123-456-7890',
      departmentId: employeesRes.data[0].departmentId,
      role: 'Test Role',
      salary: 50000,
      employeeType: 'Permanent',
      status: 'Active'
    };
    
    const createRes = await axios.post(`${API_URL}/employees`, newEmployee, { headers });
    logTest('Employees', 'Create employee', !!createRes.data._id);

    // Test 2.4: Update employee
    const updateRes = await axios.put(`${API_URL}/employees/${createRes.data._id}`, {
      ...newEmployee,
      name: 'Updated Test Employee'
    }, { headers });
    logTest('Employees', 'Update employee', updateRes.data.name === 'Updated Test Employee');

    // Test 2.5: Delete employee
    await axios.delete(`${API_URL}/employees/${createRes.data._id}`, { headers });
    logTest('Employees', 'Delete employee', true);

  } catch (error) {
    logTest('Employees', 'Employee management', false, error.message);
  }
}

async function testAttendanceSystem() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  3. ATTENDANCE SYSTEM TESTS                          ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  try {
    const auth = await login(TEST_USERS.employee);
    const headers = { Authorization: `Bearer ${auth.token}` };

    // Test 3.1: Get attendance records
    const attendanceRes = await axios.get(`${API_URL}/attendance`, { headers });
    logTest('Attendance', 'Get attendance records', Array.isArray(attendanceRes.data));

    // Test 3.2: Clock in
    const employeesRes = await axios.get(`${API_URL}/employees`, { headers });
    const currentEmployee = employeesRes.data.find(e => e.email === TEST_USERS.employee.email);
    
    if (currentEmployee) {
      const clockInRes = await axios.post(`${API_URL}/attendance`, {
        employeeId: currentEmployee._id,
        date: new Date().toISOString().split('T')[0],
        status: 'Present',
        clockIn: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })
      }, { headers });
      
      logTest('Attendance', 'Clock in', !!clockInRes.data._id);
    }

    // Test 3.3: Get weekly hours
    if (currentEmployee) {
      const weeklyRes = await axios.get(`${API_URL}/attendance/weekly/${currentEmployee._id}`, { headers });
      logTest('Attendance', 'Get weekly hours', typeof weeklyRes.data.totalMinutes === 'number');
    }

  } catch (error) {
    logTest('Attendance', 'Attendance system', false, error.message);
  }
}

async function testLeaveManagement() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  4. LEAVE MANAGEMENT TESTS                           ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  try {
    const auth = await login(TEST_USERS.employee);
    const headers = { Authorization: `Bearer ${auth.token}` };

    // Test 4.1: Get leave requests
    const leavesRes = await axios.get(`${API_URL}/leaves`, { headers });
    logTest('Leaves', 'Get leave requests', Array.isArray(leavesRes.data));

    // Test 4.2: Get leave balances
    const balancesRes = await axios.get(`${API_URL}/leaves/balance`, { headers });
    logTest('Leaves', 'Get leave balances', Array.isArray(balancesRes.data));

    // Test 4.3: Leave balance structure
    if (balancesRes.data.length > 0) {
      const balance = balancesRes.data[0];
      const hasBalances = balance.balances && Array.isArray(balance.balances);
      logTest('Leaves', 'Leave balance structure', hasBalances);
    }

    // Test 4.4: Create leave request
    const employeesRes = await axios.get(`${API_URL}/employees`, { headers });
    const currentEmployee = employeesRes.data.find(e => e.email === TEST_USERS.employee.email);
    
    if (currentEmployee) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      const leaveReq = {
        employeeId: currentEmployee._id,
        leaveType: 'Annual',
        startDate: tomorrow.toISOString().split('T')[0],
        endDate: tomorrow.toISOString().split('T')[0],
        reason: 'Test leave request'
      };
      
      const createRes = await axios.post(`${API_URL}/leaves`, leaveReq, { headers });
      logTest('Leaves', 'Create leave request', !!createRes.data._id);
    }

  } catch (error) {
    logTest('Leaves', 'Leave management', false, error.message);
  }
}

async function testNotifications() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  5. NOTIFICATION SYSTEM TESTS                        ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  try {
    const auth = await login(TEST_USERS.employee);
    const headers = { Authorization: `Bearer ${auth.token}` };

    // Test 5.1: Get notifications
    const notifRes = await axios.get(`${API_URL}/notifications`, { headers });
    logTest('Notifications', 'Get notifications', Array.isArray(notifRes.data));

    // Test 5.2: Notification structure
    if (notifRes.data.length > 0) {
      const notif = notifRes.data[0];
      const hasFields = notif.title && notif.message && (notif.timestamp || notif.createdAt);
      logTest('Notifications', 'Notification structure', hasFields);
      
      // Test 5.3: Notification link
      const hasCorrectLink = !notif.link || notif.link === 'My Leaves' || notif.link !== 'Leave Requests';
      logTest('Notifications', 'Notification link correct', hasCorrectLink, 
        notif.link ? `Link: ${notif.link}` : 'No link');
    }

    // Test 5.4: Mark as read
    if (notifRes.data.length > 0 && !notifRes.data[0].read) {
      const markRes = await axios.put(`${API_URL}/notifications/${notifRes.data[0]._id}`, {}, { headers });
      logTest('Notifications', 'Mark as read', markRes.data.read === true);
    }

  } catch (error) {
    logTest('Notifications', 'Notification system', false, error.message);
  }
}

async function testPayroll() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  6. PAYROLL SYSTEM TESTS                             ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  try {
    const auth = await login(TEST_USERS.admin);
    const headers = { Authorization: `Bearer ${auth.token}` };

    // Test 6.1: Get payroll records
    const payrollRes = await axios.get(`${API_URL}/payroll`, { headers });
    logTest('Payroll', 'Get payroll records', Array.isArray(payrollRes.data));

    // Test 6.2: Payroll structure
    if (payrollRes.data.length > 0) {
      const payroll = payrollRes.data[0];
      const hasFields = payroll.employeeId && payroll.netPay && payroll.grossPay;
      logTest('Payroll', 'Payroll structure', hasFields);
    }

    // Test 6.3: Employee exists for payroll
    if (payrollRes.data.length > 0) {
      const employeesRes = await axios.get(`${API_URL}/employees`, { headers });
      const payroll = payrollRes.data[0];
      const employeeExists = employeesRes.data.some(e => 
        e._id === payroll.employeeId || e._id === payroll.employeeId?._id
      );
      logTest('Payroll', 'Payroll has valid employee', employeeExists);
    }

  } catch (error) {
    logTest('Payroll', 'Payroll system', false, error.message);
  }
}

async function testDepartments() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  7. DEPARTMENT MANAGEMENT TESTS                      ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  try {
    const auth = await login(TEST_USERS.admin);
    const headers = { Authorization: `Bearer ${auth.token}` };

    // Test 7.1: Get departments
    const deptRes = await axios.get(`${API_URL}/departments`, { headers });
    logTest('Departments', 'Get departments', Array.isArray(deptRes.data));

    // Test 7.2: Department structure
    if (deptRes.data.length > 0) {
      const dept = deptRes.data[0];
      const hasFields = dept.name;
      logTest('Departments', 'Department structure', hasFields);
    }

  } catch (error) {
    logTest('Departments', 'Department management', false, error.message);
  }
}

async function testTasks() {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║  8. TASK MANAGEMENT TESTS                            ║');
  console.log('╚══════════════════════════════════════════════════════╝\n');

  try {
    const auth = await login(TEST_USERS.employee);
    const headers = { Authorization: `Bearer ${auth.token}` };

    // Test 8.1: Get tasks
    const tasksRes = await axios.get(`${API_URL}/tasks`, { headers });
    logTest('Tasks', 'Get tasks', Array.isArray(tasksRes.data));

  } catch (error) {
    logTest('Tasks', 'Task management', false, error.message);
  }
}

// Main test runner
async function runAllTests() {
  console.log('\n');
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║                                                              ║');
  console.log('║     FINAL COMPREHENSIVE APPLICATION TEST SUITE               ║');
  console.log('║                                                              ║');
  console.log('║     Testing from User & Client Perspectives                  ║');
  console.log('║                                                              ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log('\n');
  console.log('📋 Test Environment:');
  console.log(`   API URL: ${API_URL}`);
  console.log(`   Frontend URL: ${FRONTEND_URL}`);
  console.log(`   Date: ${new Date().toLocaleString()}`);
  console.log('\n');

  try {
    await testAuthentication();
    await testEmployeeManagement();
    await testAttendanceSystem();
    await testLeaveManagement();
    await testNotifications();
    await testPayroll();
    await testDepartments();
    await testTasks();

    // Print summary
    console.log('\n');
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║                      TEST SUMMARY                            ║');
    console.log('╚══════════════════════════════════════════════════════════════╝');
    console.log('\n');
    console.log(`📊 Total Tests: ${testResults.total}`);
    console.log(`✅ Passed: ${testResults.passed} (${((testResults.passed/testResults.total)*100).toFixed(1)}%)`);
    console.log(`❌ Failed: ${testResults.failed} (${((testResults.failed/testResults.total)*100).toFixed(1)}%)`);
    console.log('\n');

    if (testResults.failed > 0) {
      console.log('❌ FAILED TESTS:\n');
      testResults.errors.forEach((error, index) => {
        console.log(`${index + 1}. [${error.category}] ${error.test}`);
        if (error.message) console.log(`   ${error.message}`);
      });
      console.log('\n');
    }

    const passRate = (testResults.passed / testResults.total) * 100;
    let status = '🔴 NOT READY';
    if (passRate >= 95) status = '🟢 READY FOR SUBMISSION';
    else if (passRate >= 80) status = '🟡 NEEDS MINOR FIXES';
    else if (passRate >= 60) status = '🟠 NEEDS WORK';

    console.log(`📈 Pass Rate: ${passRate.toFixed(1)}%`);
    console.log(`🎯 Status: ${status}`);
    console.log('\n');

    // Save results to file
    const report = {
      date: new Date().toISOString(),
      environment: { api: API_URL, frontend: FRONTEND_URL },
      results: testResults,
      passRate: passRate.toFixed(1) + '%',
      status
    };

    fs.writeFileSync('test-results.json', JSON.stringify(report, null, 2));
    console.log('📄 Detailed results saved to: test-results.json\n');

    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║                    NEXT STEPS                                ║');
    console.log('╚══════════════════════════════════════════════════════════════╝\n');
    
    if (passRate >= 95) {
      console.log('✅ Application is ready for submission!');
      console.log('\n📝 Before submitting:');
      console.log('   1. Run database fix scripts');
      console.log('   2. Test manually in browser');
      console.log('   3. Check all user roles');
      console.log('   4. Review documentation');
      console.log('   5. Create deployment guide\n');
    } else {
      console.log('⚠️  Please fix the failed tests before submission.');
      console.log('\n📝 Recommended actions:');
      console.log('   1. Review failed tests above');
      console.log('   2. Fix identified issues');
      console.log('   3. Run tests again');
      console.log('   4. Aim for 95%+ pass rate\n');
    }

  } catch (error) {
    console.error('\n❌ Test suite error:', error.message);
    console.error('\n⚠️  Make sure:');
    console.error('   1. MongoDB is running');
    console.error('   2. Backend server is running (npm start in server folder)');
    console.error('   3. Database has been seeded\n');
    process.exit(1);
  }
}

// Run tests
runAllTests();
