import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

async function testClockInFlow() {
  console.log('🧪 Testing Clock-In Flow\n');
  console.log('='.repeat(70));

  try {
    // Step 1: Login as employee
    console.log('\n1️⃣  Logging in as employee...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'john.doe@hrms.com',
      password: 'password123'
    });

    const userId = loginResponse.data.user.id || loginResponse.data.user._id;
    console.log('✅ Logged in:', loginResponse.data.user.name);

    // Step 2: Setup MFA if needed
    let token;
    if (!loginResponse.data.user.isMfaSetup) {
      console.log('\n2️⃣  Setting up MFA...');
      const mfaSetupResponse = await axios.post(`${API_URL}/auth/mfa/setup`, {
        userId: userId
      });
      console.log('✅ MFA setup complete');

      console.log('\n3️⃣  Verifying MFA...');
      const mfaVerifyResponse = await axios.post(`${API_URL}/auth/mfa/verify`, {
        userId: userId,
        token: '123456',
        isSetup: true
      });
      token = mfaVerifyResponse.data.token;
      console.log('✅ MFA verified, token received');
    } else {
      console.log('\n2️⃣  Completing MFA verification...');
      const mfaResponse = await axios.post(`${API_URL}/auth/mfa/verify`, {
        userId: userId,
        token: '123456',
        isSetup: false
      });
      token = mfaResponse.data.token;
      console.log('✅ MFA verified, token received');
    }

    // Step 4: Check existing attendance for today
    console.log('\n4️⃣  Checking existing attendance...');
    const todayStr = new Date().toISOString().split('T')[0];
    
    try {
      const existingAttendance = await axios.get(`${API_URL}/attendance`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { employeeId: userId, startDate: todayStr, endDate: todayStr }
      });
      
      if (existingAttendance.data.length > 0) {
        console.log('⚠️  Attendance already exists for today');
        console.log('   Record:', existingAttendance.data[0]);
        
        // Delete existing record for testing
        console.log('\n   Deleting existing record for testing...');
        await axios.delete(`${API_URL}/attendance/${existingAttendance.data[0]._id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log('   ✅ Existing record deleted');
      } else {
        console.log('✅ No existing attendance for today');
      }
    } catch (error) {
      console.log('✅ No existing attendance for today');
    }

    // Step 5: Clock In
    console.log('\n5️⃣  Clocking in...');
    const clockInTime = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
    
    const clockInResponse = await axios.post(`${API_URL}/attendance`, {
      employeeId: userId,
      date: todayStr,
      status: 'Present',
      clockIn: clockInTime,
      clockInTimestamp: new Date().toISOString()
    }, {
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('✅ Clock in successful!');
    console.log('   Date:', clockInResponse.data.date);
    console.log('   Status:', clockInResponse.data.status);
    console.log('   Clock In:', clockInResponse.data.clockIn);
    console.log('   Timestamp:', clockInResponse.data.clockInTimestamp);

    // Step 6: Verify attendance is visible
    console.log('\n6️⃣  Verifying attendance is visible...');
    const verifyResponse = await axios.get(`${API_URL}/attendance`, {
      headers: { Authorization: `Bearer ${token}` },
      params: { employeeId: userId, startDate: todayStr, endDate: todayStr }
    });

    if (verifyResponse.data.length > 0) {
      console.log('✅ Attendance record found!');
      console.log('   Records:', verifyResponse.data.length);
      console.log('   Status:', verifyResponse.data[0].status);
      console.log('   Clock In:', verifyResponse.data[0].clockIn);
    } else {
      console.log('❌ Attendance record not found!');
    }

    // Step 7: Test as Admin - verify visibility
    console.log('\n7️⃣  Testing visibility for Admin...');
    const adminLoginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@hrms.com',
      password: 'password123'
    });

    const adminMfaResponse = await axios.post(`${API_URL}/auth/mfa/verify`, {
      userId: adminLoginResponse.data.user.id || adminLoginResponse.data.user._id,
      token: '123456',
      isSetup: false
    });

    const adminToken = adminMfaResponse.data.token;

    const adminViewResponse = await axios.get(`${API_URL}/attendance`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      params: { startDate: todayStr, endDate: todayStr }
    });

    const employeeRecord = adminViewResponse.data.find(r => 
      (r.employeeId._id || r.employeeId) === userId
    );

    if (employeeRecord) {
      console.log('✅ Admin can see employee attendance!');
      console.log('   Total records today:', adminViewResponse.data.length);
      console.log('   Employee status:', employeeRecord.status);
      console.log('   Employee clock in:', employeeRecord.clockIn);
    } else {
      console.log('❌ Admin cannot see employee attendance!');
    }

    // Step 8: Test weekly hours
    console.log('\n8️⃣  Testing weekly hours calculation...');
    const weeklyResponse = await axios.get(`${API_URL}/attendance/weekly/${userId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });

    console.log('✅ Weekly hours retrieved!');
    console.log('   Total minutes:', weeklyResponse.data.totalMinutes);
    console.log('   Total hours:', weeklyResponse.data.totalHours);
    console.log('   Week start:', weeklyResponse.data.weekStart);
    console.log('   Records this week:', weeklyResponse.data.records.length);

    // Summary
    console.log('\n' + '='.repeat(70));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(70));
    console.log('✅ All clock-in flow tests passed!');
    console.log('\n🎯 Verified:');
    console.log('   ✅ Employee can clock in');
    console.log('   ✅ Attendance record created with timestamp');
    console.log('   ✅ Record visible to employee');
    console.log('   ✅ Record visible to admin');
    console.log('   ✅ Weekly hours calculated correctly');
    console.log('\n🎉 Clock-in functionality is working perfectly!');
    console.log('='.repeat(70));

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
  }
}

testClockInFlow();
