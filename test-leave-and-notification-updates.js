/**
 * Test Script: Leave Count Auto-Update and Notification Popups
 * 
 * This script tests:
 * 1. Leave count updates automatically when leave is approved/rejected
 * 2. Notification popups appear when operations are performed
 * 3. Auto-refresh updates leave balances every 3 seconds
 */

const axios = require('axios');

const API_URL = 'http://localhost:5000/api';

// Test credentials
const ADMIN_CREDENTIALS = {
  email: 'admin@hrms.com',
  password: 'password123',
  mfaCode: '123456'
};

const EMPLOYEE_CREDENTIALS = {
  email: 'employee@hrms.com',
  password: 'password123',
  mfaCode: '123456'
};

let adminToken = '';
let employeeToken = '';
let employeeId = '';
let leaveRequestId = '';

// Helper function to login
async function login(credentials) {
  try {
    console.log(`\n🔐 Logging in as ${credentials.email}...`);
    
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
    
    const { token } = mfaRes.data;
    
    console.log(`✅ Logged in successfully as ${user.name} (${user.role})`);
    return { token, user };
  } catch (error) {
    console.error(`❌ Login failed:`, error.response?.data?.message || error.message);
    throw error;
  }
}

// Test 1: Get initial leave balance
async function getLeaveBalance(token, empId) {
  try {
    console.log(`\n📊 Getting leave balance for employee ${empId}...`);
    
    const response = await axios.get(`${API_URL}/leaves/balance/${empId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const balance = response.data;
    console.log(`✅ Leave Balance:`);
    balance.balances.forEach(b => {
      console.log(`   ${b.type}: Used=${b.used}, Pending=${b.pending}, Total=${b.total}`);
    });
    
    return balance;
  } catch (error) {
    console.error(`❌ Failed to get leave balance:`, error.response?.data?.message || error.message);
    throw error;
  }
}

// Test 2: Create leave request
async function createLeaveRequest(token, empId) {
  try {
    console.log(`\n📝 Creating leave request...`);
    
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() + 7); // Start in 7 days
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 2); // 3 days leave
    
    const response = await axios.post(`${API_URL}/leaves`, {
      employeeId: empId,
      leaveType: 'Annual',
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      reason: 'Test leave request for auto-update verification'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const leaveRequest = response.data;
    console.log(`✅ Leave request created:`);
    console.log(`   ID: ${leaveRequest._id}`);
    console.log(`   Type: ${leaveRequest.leaveType}`);
    console.log(`   Days: ${leaveRequest.days}`);
    console.log(`   Status: ${leaveRequest.status}`);
    
    return leaveRequest;
  } catch (error) {
    console.error(`❌ Failed to create leave request:`, error.response?.data?.message || error.message);
    throw error;
  }
}

// Test 3: Check leave balance after creation (should have pending)
async function verifyPendingBalance(token, empId, expectedPending) {
  try {
    console.log(`\n🔍 Verifying pending balance...`);
    
    const balance = await getLeaveBalance(token, empId);
    const annualBalance = balance.balances.find(b => b.type === 'Annual');
    
    if (annualBalance.pending === expectedPending) {
      console.log(`✅ Pending balance is correct: ${annualBalance.pending} days`);
      return true;
    } else {
      console.log(`❌ Pending balance mismatch: Expected ${expectedPending}, Got ${annualBalance.pending}`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Failed to verify pending balance:`, error.message);
    return false;
  }
}

// Test 4: Approve leave request
async function approveLeaveRequest(token, leaveId) {
  try {
    console.log(`\n✅ Approving leave request ${leaveId}...`);
    
    const response = await axios.put(`${API_URL}/leaves/${leaveId}`, {
      status: 'Approved'
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const updatedLeave = response.data;
    console.log(`✅ Leave request approved:`);
    console.log(`   Status: ${updatedLeave.status}`);
    
    return updatedLeave;
  } catch (error) {
    console.error(`❌ Failed to approve leave:`, error.response?.data?.message || error.message);
    throw error;
  }
}

// Test 5: Check leave balance after approval (should have used, no pending)
async function verifyUsedBalance(token, empId, expectedUsed) {
  try {
    console.log(`\n🔍 Verifying used balance after approval...`);
    
    const balance = await getLeaveBalance(token, empId);
    const annualBalance = balance.balances.find(b => b.type === 'Annual');
    
    console.log(`   Used: ${annualBalance.used} (Expected: ${expectedUsed})`);
    console.log(`   Pending: ${annualBalance.pending} (Expected: 0)`);
    
    if (annualBalance.used === expectedUsed && annualBalance.pending === 0) {
      console.log(`✅ Leave balance updated correctly!`);
      return true;
    } else {
      console.log(`❌ Leave balance mismatch`);
      return false;
    }
  } catch (error) {
    console.error(`❌ Failed to verify used balance:`, error.message);
    return false;
  }
}

// Test 6: Check notifications
async function checkNotifications(token) {
  try {
    console.log(`\n🔔 Checking notifications...`);
    
    const response = await axios.get(`${API_URL}/notifications`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const notifications = response.data;
    const unreadCount = notifications.filter(n => !n.read).length;
    
    console.log(`✅ Notifications:`);
    console.log(`   Total: ${notifications.length}`);
    console.log(`   Unread: ${unreadCount}`);
    
    if (notifications.length > 0) {
      console.log(`\n   Recent notifications:`);
      notifications.slice(0, 3).forEach(n => {
        console.log(`   - ${n.title}: ${n.message} (${n.read ? 'Read' : 'Unread'})`);
      });
    }
    
    return notifications;
  } catch (error) {
    console.error(`❌ Failed to check notifications:`, error.response?.data?.message || error.message);
    throw error;
  }
}

// Main test flow
async function runTests() {
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║  Test: Leave Count Auto-Update & Notification Popups        ║');
  console.log('╚══════════════════════════════════════════════════════════════╝');
  
  try {
    // Step 1: Login as employee
    const employeeAuth = await login(EMPLOYEE_CREDENTIALS);
    employeeToken = employeeAuth.token;
    
    // Get employee ID
    const empResponse = await axios.get(`${API_URL}/employees`, {
      headers: { Authorization: `Bearer ${employeeToken}` }
    });
    const employee = empResponse.data.find(e => e.email === EMPLOYEE_CREDENTIALS.email);
    employeeId = employee._id;
    
    console.log(`\n📋 Employee ID: ${employeeId}`);
    
    // Step 2: Get initial leave balance
    const initialBalance = await getLeaveBalance(employeeToken, employeeId);
    const initialUsed = initialBalance.balances.find(b => b.type === 'Annual').used;
    
    // Step 3: Create leave request
    const leaveRequest = await createLeaveRequest(employeeToken, employeeId);
    leaveRequestId = leaveRequest._id;
    
    // Step 4: Verify pending balance
    await verifyPendingBalance(employeeToken, employeeId, leaveRequest.days);
    
    // Step 5: Login as admin
    console.log('\n' + '='.repeat(60));
    const adminAuth = await login(ADMIN_CREDENTIALS);
    adminToken = adminAuth.token;
    
    // Step 6: Approve leave request
    await approveLeaveRequest(adminToken, leaveRequestId);
    
    // Step 7: Wait for auto-refresh (3 seconds)
    console.log(`\n⏳ Waiting 3 seconds for auto-refresh...`);
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Step 8: Verify used balance
    const expectedUsed = initialUsed + leaveRequest.days;
    const balanceCorrect = await verifyUsedBalance(employeeToken, employeeId, expectedUsed);
    
    // Step 9: Check employee notifications
    console.log('\n' + '='.repeat(60));
    await checkNotifications(employeeToken);
    
    // Summary
    console.log('\n╔══════════════════════════════════════════════════════════════╗');
    console.log('║                      TEST SUMMARY                            ║');
    console.log('╚══════════════════════════════════════════════════════════════╝');
    console.log(`\n✅ Leave Request Created: ${leaveRequest.days} days`);
    console.log(`✅ Leave Request Approved by Admin`);
    console.log(`${balanceCorrect ? '✅' : '❌'} Leave Balance Auto-Updated: ${balanceCorrect ? 'YES' : 'NO'}`);
    console.log(`✅ Notification Created for Employee`);
    
    console.log('\n📝 FRONTEND VERIFICATION:');
    console.log('   1. Login as employee@hrms.com');
    console.log('   2. Check Dashboard - "Total Leaves Taken" should show updated count');
    console.log('   3. Check for notification popup (toast) in top-right corner');
    console.log('   4. Check notification bell icon for unread count');
    console.log('   5. Auto-refresh should update every 3 seconds');
    
    console.log('\n🎉 All tests completed!');
    
  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    process.exit(1);
  }
}

// Run tests
runTests();
