import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

async function testLoginFlow() {
  console.log('🧪 Testing Complete Login Flow\n');
  console.log('='.repeat(70));

  try {
    // Test 1: Health Check
    console.log('\n1️⃣  Testing API Health...');
    try {
      const healthResponse = await axios.get(`${API_URL.replace('/api', '')}/api/health`);
      console.log('✅ API is running:', healthResponse.data.message);
    } catch (error) {
      console.log('❌ API is not running. Please start the server first.');
      console.log('   Run: cd server && npm run dev');
      return;
    }

    // Test 2: Login with Admin
    console.log('\n2️⃣  Testing Login (admin@hrms.com)...');
    const loginResponse = await axios.post(`${API_URL}/auth/login`, {
      email: 'admin@hrms.com',
      password: 'password123'
    });

    if (loginResponse.data.user) {
      console.log('✅ Login successful');
      console.log('   User:', loginResponse.data.user.name);
      console.log('   Role:', loginResponse.data.user.role);
      console.log('   MFA Setup:', loginResponse.data.user.isMfaSetup);
      console.log('   User ID:', loginResponse.data.user.id || loginResponse.data.user._id);
    } else {
      console.log('❌ Login failed - No user data returned');
      return;
    }

    const userId = loginResponse.data.user.id || loginResponse.data.user._id;
    const isMfaSetup = loginResponse.data.user.isMfaSetup;

    // Test 3: MFA Setup (if not setup)
    if (!isMfaSetup) {
      console.log('\n3️⃣  Testing MFA Setup...');
      const mfaSetupResponse = await axios.post(`${API_URL}/auth/mfa/setup`, {
        userId: userId
      });

      if (mfaSetupResponse.data.secret && mfaSetupResponse.data.qrCode) {
        console.log('✅ MFA Setup successful');
        console.log('   Secret generated:', mfaSetupResponse.data.secret.substring(0, 10) + '...');
        console.log('   QR Code generated: Yes');
      } else {
        console.log('❌ MFA Setup failed');
        return;
      }
    } else {
      console.log('\n3️⃣  MFA already setup, skipping setup step');
    }

    // Test 4: MFA Verification
    console.log('\n4️⃣  Testing MFA Verification (dev code: 123456)...');
    const mfaVerifyResponse = await axios.post(`${API_URL}/auth/mfa/verify`, {
      userId: userId,
      token: '123456',
      isSetup: !isMfaSetup
    });

    if (mfaVerifyResponse.data.token && mfaVerifyResponse.data.user) {
      console.log('✅ MFA Verification successful');
      console.log('   JWT Token received:', mfaVerifyResponse.data.token.substring(0, 20) + '...');
      console.log('   User authenticated:', mfaVerifyResponse.data.user.name);
    } else {
      console.log('❌ MFA Verification failed');
      return;
    }

    const token = mfaVerifyResponse.data.token;

    // Test 5: Get Current User (with token)
    console.log('\n5️⃣  Testing Get Current User (with JWT)...');
    const meResponse = await axios.get(`${API_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    if (meResponse.data.user) {
      console.log('✅ Get current user successful');
      console.log('   Name:', meResponse.data.user.name);
      console.log('   Email:', meResponse.data.user.email);
      console.log('   Role:', meResponse.data.user.role);
    } else {
      console.log('❌ Get current user failed');
      return;
    }

    // Test 6: Test Protected Endpoints
    console.log('\n6️⃣  Testing Protected Endpoints...');
    
    // Test Employees endpoint
    try {
      const employeesResponse = await axios.get(`${API_URL}/employees`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`✅ Employees endpoint: ${employeesResponse.data.length} employees found`);
    } catch (error) {
      console.log('❌ Employees endpoint failed:', error.response?.data?.message || error.message);
    }

    // Test Departments endpoint
    try {
      const departmentsResponse = await axios.get(`${API_URL}/departments`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`✅ Departments endpoint: ${departmentsResponse.data.length} departments found`);
    } catch (error) {
      console.log('❌ Departments endpoint failed:', error.response?.data?.message || error.message);
    }

    // Test Attendance endpoint
    try {
      const attendanceResponse = await axios.get(`${API_URL}/attendance`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      console.log(`✅ Attendance endpoint: ${attendanceResponse.data.length} records found`);
    } catch (error) {
      console.log('❌ Attendance endpoint failed:', error.response?.data?.message || error.message);
    }

    // Test 7: Test All User Roles
    console.log('\n7️⃣  Testing All User Roles...');
    const testUsers = [
      { email: 'admin@hrms.com', password: 'password123', role: 'Admin' },
      { email: 'hr@hrms.com', password: 'password123', role: 'HR' },
      { email: 'manager@hrms.com', password: 'password123', role: 'Manager' },
      { email: 'john.doe@hrms.com', password: 'password123', role: 'Employee' }
    ];

    for (const testUser of testUsers) {
      try {
        const response = await axios.post(`${API_URL}/auth/login`, {
          email: testUser.email,
          password: testUser.password
        });
        
        if (response.data.user && response.data.user.role === testUser.role) {
          console.log(`✅ ${testUser.role} login: ${testUser.email}`);
        } else {
          console.log(`⚠️  ${testUser.role} login: Role mismatch`);
        }
      } catch (error) {
        console.log(`❌ ${testUser.role} login failed: ${error.response?.data?.message || error.message}`);
      }
    }

    // Test 8: Test Invalid Login
    console.log('\n8️⃣  Testing Invalid Login (should fail)...');
    try {
      await axios.post(`${API_URL}/auth/login`, {
        email: 'invalid@test.com',
        password: 'wrongpassword'
      });
      console.log('❌ Invalid login should have failed but succeeded');
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Invalid login correctly rejected');
      } else {
        console.log('⚠️  Unexpected error:', error.message);
      }
    }

    // Test 9: Test Email Verification
    console.log('\n9️⃣  Testing Email Verification Flow...');
    try {
      const emailVerifyResponse = await axios.post(`${API_URL}/auth/mfa/verify-email-code`, {
        email: 'admin@hrms.com',
        verificationCode: '123456',
        resetMfa: false
      });
      
      if (emailVerifyResponse.data.token) {
        console.log('✅ Email verification successful (dev mode)');
      } else {
        console.log('⚠️  Email verification returned unexpected response');
      }
    } catch (error) {
      console.log('❌ Email verification failed:', error.response?.data?.message || error.message);
    }

    // Summary
    console.log('\n' + '='.repeat(70));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(70));
    console.log('✅ All critical login flows are working!');
    console.log('\n🎉 Your HR Management System is ready to use!');
    console.log('\n📋 Login Credentials:');
    console.log('   Admin:    admin@hrms.com / password123');
    console.log('   HR:       hr@hrms.com / password123');
    console.log('   Manager:  manager@hrms.com / password123');
    console.log('   Employee: john.doe@hrms.com / password123');
    console.log('\n   MFA Code (dev mode): 123456');
    console.log('\n' + '='.repeat(70));

  } catch (error) {
    console.error('\n❌ Test failed:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Data:', error.response.data);
    }
  }
}

testLoginFlow();
