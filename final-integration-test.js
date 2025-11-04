/**
 * FINAL INTEGRATION TEST
 * Tests all interconnected workflows and features
 */

const axios = require('axios');

const API_URL = 'http://localhost:5000/api';
const USERS = {
  admin: { email: 'admin@hrms.com', password: 'password123', mfaCode: '123456' },
  employee: { email: 'employee@hrms.com', password: 'password123', mfaCode: '123456' }
};

let results = { total: 0, passed: 0, failed: 0, errors: [] };

function log(test, pass, msg = '') {
  results.total++;
  console.log(`${pass ? '✅' : '❌'} ${test}${msg ? ': ' + msg : ''}`);
  pass ? results.passed++ : (results.failed++, results.errors.push({ test, msg }));
}

async function login(creds) {
  const loginRes = await axios.post(`${API_URL}/auth/login`, creds);
  const mfaRes = await axios.post(`${API_URL}/auth/verify-mfa`, {
    userId: loginRes.data.user.id,
    code: creds.mfaCode
  }, { headers: { Authorization: `Bearer ${loginRes.data.token}` }});
  return { token: mfaRes.data.token, user: mfaRes.data.user };
}

async function runTests() {
  console.log('\n🔍 FINAL INTEGRATION TEST\n');
  
  try {
    // Test 1: Complete Leave Workflow
    console.log('\n📋 Test 1: Complete Leave Request Workflow');
    const empAuth = await login(USERS.employee);
    const adminAuth = await login(USERS.admin);
    
    const employees = await axios.get(`${API_URL}/employees`, {
      headers: { Authorization: `Bearer ${empAuth.token}` }
    });
    const emp = employees.data.find(e => e.email === USERS.employee.email);
    
    // Get initial balance
    const initialBalance = await axios.get(`${API_URL}/leaves/balance/${emp._id}`, {
      headers: { Authorization: `Bearer ${empAuth.token}` }
    });
    const initialUsed = initialBalance.data.balances.find(b => b.type === 'Annual').used;
    log('Get initial leave balance', true, `Used: ${initialUsed}`);
    
    // Submit leave
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const leaveReq = await axios.post(`${API_URL}/leaves`, {
      employeeId: emp._id,
      leaveType: 'Annual',
      startDate: tomorrow.toISOString().split('T')[0],
      endDate: tomorrow.toISOString().split('T')[0],
      reason: 'Integration test'
    }, { headers: { Authorization: `Bearer ${empAuth.token}` }});
    log('Employee submits leave', !!leaveReq.data._id);
    
    // Check pending increased
    const afterSubmit = await axios.get(`${API_URL}/leaves/balance/${emp._id}`, {
      headers: { Authorization: `Bearer ${empAuth.token}` }
    });
    const pending = afterSubmit.data.balances.find(b => b.type === 'Annual').pending;
    log('Pending count increased', pending > 0, `Pending: ${pending}`);
    
    // Admin approves
    await axios.put(`${API_URL}/leaves/${leaveReq.data._id}`, {
      status: 'Approved'
    }, { headers: { Authorization: `Bearer ${adminAuth.token}` }});
    log('Admin approves leave', true);
    
    // Check used increased, pending decreased
    const afterApprove = await axios.get(`${API_URL}/leaves/balance/${emp._id}`, {
      headers: { Authorization: `Bearer ${empAuth.token}` }
    });
    const finalUsed = afterApprove.data.balances.find(b => b.type === 'Annual').used;
    const finalPending = afterApprove.data.balances.find(b => b.type === 'Annual').pending;
    log('Used count increased', finalUsed > initialUsed, `Used: ${initialUsed} → ${finalUsed}`);
    log('Pending count decreased', finalPending === 0, `Pending: ${finalPending}`);
    
    // Check notification created
    const notifications = await axios.get(`${API_URL}/notifications`, {
      headers: { Authorization: `Bearer ${empAuth.token}` }
    });
    const leaveNotif = notifications.data.find(n => n.title.includes('Leave Request'));
    log('Notification created', !!leaveNotif);
    log('Notification has correct link', leaveNotif?.link === 'My Leaves', `Link: ${leaveNotif?.link}`);
    log('Notification has timestamp', !!(leaveNotif?.timestamp || leaveNotif?.createdAt));
    
    // Test 2: Attendance Workflow
    console.log('\n⏰ Test 2: Attendance Clock In/Out Workflow');
    
    const todayStr = new Date().toISOString().split('T')[0];
    const clockInRes = await axios.post(`${API_URL}/attendance`, {
      employeeId: emp._id,
      date: todayStr,
      status: 'Present',
      clockIn: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
      clockInTimestamp: new Date().toISOString()
    }, { headers: { Authorization: `Bearer ${empAuth.token}` }});
    log('Clock in creates record', !!clockInRes.data._id);
    
    const attendance = await axios.get(`${API_URL}/attendance`, {
      headers: { Authorization: `Bearer ${empAuth.token}` }
    });
    const todayRecord = attendance.data.find(r => r.date === todayStr);
    log('Attendance record exists', !!todayRecord);
    log('Clock in time recorded', !!todayRecord?.clockIn);
    
    // Test 3: Payroll Integration
    console.log('\n💰 Test 3: Payroll System Integration');
    
    const payroll = await axios.get(`${API_URL}/payroll`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` }
    });
    log('Get payroll records', payroll.data.length > 0);
    
    if (payroll.data.length > 0) {
      const record = payroll.data[0];
      const empExists = employees.data.some(e => 
        e._id === record.employeeId || e._id === record.employeeId?._id
      );
      log('Payroll has valid employee', empExists);
      log('Payroll has calculations', record.netPay > 0 && record.grossPay > 0);
    }
    
    // Test 4: Real-time Data Consistency
    console.log('\n🔄 Test 4: Data Consistency Across Users');
    
    const empData = await axios.get(`${API_URL}/employees`, {
      headers: { Authorization: `Bearer ${empAuth.token}` }
    });
    const adminData = await axios.get(`${API_URL}/employees`, {
      headers: { Authorization: `Bearer ${adminAuth.token}` }
    });
    log('Employee and Admin see same data', empData.data.length === adminData.data.length);
    
    // Test 5: Role-Based Access
    console.log('\n🔒 Test 5: Role-Based Access Control');
    
    try {
      await axios.post(`${API_URL}/employees`, {
        name: 'Test', email: 'test@test.com'
      }, { headers: { Authorization: `Bearer ${empAuth.token}` }});
      log('Employee cannot create employee', false);
    } catch (error) {
      log('Employee cannot create employee', error.response?.status === 403);
    }
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('TEST SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total: ${results.total}`);
    console.log(`✅ Passed: ${results.passed} (${((results.passed/results.total)*100).toFixed(1)}%)`);
    console.log(`❌ Failed: ${results.failed}`);
    
    if (results.failed > 0) {
      console.log('\n❌ FAILED TESTS:');
      results.errors.forEach((e, i) => console.log(`${i+1}. ${e.test}: ${e.msg}`));
    }
    
    const status = results.passed/results.total >= 0.95 ? '🟢 READY' : '🟡 NEEDS WORK';
    console.log(`\nStatus: ${status}\n`);
    
  } catch (error) {
    console.error('\n❌ Test Error:', error.message);
    console.error('Make sure MongoDB and servers are running!\n');
  }
}

runTests();
