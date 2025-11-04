import mongoose from 'mongoose';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config({ path: './server/.env' });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hr_management_system';

// Requirements from specification
const requirements = {
  authentication: {
    name: '🔐 Authentication System',
    checks: [
      'Multi-Factor Authentication (MFA) with TOTP',
      'JWT token authentication',
      'Password hashing with bcrypt',
      'Account lockout after failed attempts',
      'Role-based access control',
      'MFA recovery system',
      'Email verification'
    ]
  },
  features: {
    name: '📊 8 Core Feature Modules',
    modules: [
      'Dashboard Module',
      'Employee Management Module',
      'Attendance Tracking Module',
      'Leave Management Module',
      'Department Management Module',
      'Task Management Module',
      'Payroll Management Module',
      'Reports & Analytics Module'
    ]
  },
  database: {
    name: '🗄️ Database Collections',
    collections: [
      'users',
      'employees',
      'departments',
      'attendances',
      'leaverequests',
      'tasks',
      'payrolls',
      'notifications'
    ]
  },
  api: {
    name: '🔧 API Endpoints',
    routes: [
      '/api/auth',
      '/api/employees',
      '/api/departments',
      '/api/attendance',
      '/api/leaves',
      '/api/tasks',
      '/api/payroll',
      '/api/reports'
    ]
  },
  frontend: {
    name: '🎨 Frontend Components',
    components: [
      'LoginPage',
      'MFASetupPage',
      'MFAVerificationPage',
      'DashboardPage',
      'EmployeesPage',
      'DepartmentsPage',
      'AttendancePage',
      'LeavePage',
      'TasksPage',
      'PayrollPage',
      'ReportsPage'
    ]
  }
};

async function verifyRequirements() {
  console.log('🔍 HR Management System - Requirements Verification\n');
  console.log('=' .repeat(60));

  const results = {
    passed: 0,
    failed: 0,
    warnings: 0
  };

  // 1. Check Authentication System
  console.log(`\n${requirements.authentication.name}`);
  console.log('-'.repeat(60));
  
  const authFiles = [
    'server/routes/auth.js',
    'server/middleware/auth.js',
    'server/models/User.js',
    'services/authService.ts'
  ];
  
  for (const file of authFiles) {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file}`);
      results.passed++;
    } else {
      console.log(`❌ ${file} - MISSING`);
      results.failed++;
    }
  }

  // Check for MFA features in auth.js
  const authContent = fs.readFileSync('server/routes/auth.js', 'utf8');
  const mfaFeatures = [
    { name: 'MFA Setup', pattern: /mfa\/setup/ },
    { name: 'MFA Verify', pattern: /mfa\/verify/ },
    { name: 'MFA Recovery', pattern: /mfa\/recovery/ },
    { name: 'Email Verification', pattern: /verify-email-code/ },
    { name: 'Password Reset', pattern: /forgot-password/ },
    { name: 'Account Lockout', pattern: /lockUntil/ }
  ];

  for (const feature of mfaFeatures) {
    if (feature.pattern.test(authContent)) {
      console.log(`✅ ${feature.name} implemented`);
      results.passed++;
    } else {
      console.log(`❌ ${feature.name} - NOT FOUND`);
      results.failed++;
    }
  }

  // 2. Check Database Collections
  console.log(`\n${requirements.database.name}`);
  console.log('-'.repeat(60));
  
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ MongoDB connection successful');
    results.passed++;

    const collections = await mongoose.connection.db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);

    for (const collection of requirements.database.collections) {
      if (collectionNames.includes(collection)) {
        const count = await mongoose.connection.db.collection(collection).countDocuments();
        console.log(`✅ ${collection} (${count} documents)`);
        results.passed++;
      } else {
        console.log(`⚠️  ${collection} - Collection not found (will be created on first use)`);
        results.warnings++;
      }
    }

    // Check for default users
    const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
    const users = await User.find({});
    console.log(`\n👥 Users in database: ${users.length}`);
    const requiredUsers = ['admin@hrms.com', 'hr@hrms.com', 'manager@hrms.com', 'john.doe@hrms.com'];
    for (const email of requiredUsers) {
      const user = users.find(u => u.email === email);
      if (user) {
        console.log(`✅ ${email} (${user.role})`);
        results.passed++;
      } else {
        console.log(`❌ ${email} - MISSING`);
        results.failed++;
      }
    }

    await mongoose.connection.close();
  } catch (error) {
    console.log(`❌ MongoDB connection failed: ${error.message}`);
    results.failed++;
  }

  // 3. Check API Routes
  console.log(`\n${requirements.api.name}`);
  console.log('-'.repeat(60));
  
  const routeFiles = [
    'server/routes/auth.js',
    'server/routes/employees.js',
    'server/routes/departments.js',
    'server/routes/attendance.js',
    'server/routes/leaves.js',
    'server/routes/tasks.js',
    'server/routes/payroll.js',
    'server/routes/reports.js'
  ];

  for (const file of routeFiles) {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file}`);
      results.passed++;
    } else {
      console.log(`❌ ${file} - MISSING`);
      results.failed++;
    }
  }

  // 4. Check Frontend Components
  console.log(`\n${requirements.frontend.name}`);
  console.log('-'.repeat(60));
  
  const componentFiles = [
    'components/LoginPage.tsx',
    'components/mfa/MFASetupPage.tsx',
    'components/mfa/MFAVerificationPage.tsx',
    'components/pages/DashboardPage.tsx',
    'components/pages/EmployeesPage.tsx',
    'components/pages/DepartmentsPage.tsx',
    'components/pages/AttendancePage.tsx',
    'components/pages/LeavePage.tsx',
    'components/pages/TasksPage.tsx',
    'components/pages/PayrollPage.tsx',
    'components/pages/ReportsPage.tsx'
  ];

  for (const file of componentFiles) {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file}`);
      results.passed++;
    } else {
      console.log(`❌ ${file} - MISSING`);
      results.failed++;
    }
  }

  // 5. Check Core Features
  console.log(`\n${requirements.features.name}`);
  console.log('-'.repeat(60));
  
  const featureChecks = [
    { name: 'Dashboard Module', file: 'components/pages/DashboardPage.tsx' },
    { name: 'Employee Management', file: 'components/pages/EmployeesPage.tsx' },
    { name: 'Attendance Tracking', file: 'components/pages/AttendancePage.tsx' },
    { name: 'Leave Management', file: 'components/pages/LeavePage.tsx' },
    { name: 'Department Management', file: 'components/pages/DepartmentsPage.tsx' },
    { name: 'Task Management', file: 'components/pages/TasksPage.tsx' },
    { name: 'Payroll Management', file: 'components/pages/PayrollPage.tsx' },
    { name: 'Reports & Analytics', file: 'components/pages/ReportsPage.tsx' }
  ];

  for (const feature of featureChecks) {
    if (fs.existsSync(feature.file)) {
      console.log(`✅ ${feature.name}`);
      results.passed++;
    } else {
      console.log(`❌ ${feature.name} - MISSING`);
      results.failed++;
    }
  }

  // 6. Check Real-time Features
  console.log(`\n🔄 Real-time Data Synchronization`);
  console.log('-'.repeat(60));
  
  const appContent = fs.readFileSync('App.tsx', 'utf8');
  const realtimeFeatures = [
    { name: 'Auto-load on authentication', pattern: /loadDataFromAPI/ },
    { name: 'Auto-refresh every 5 seconds', pattern: /5000.*refresh/i },
    { name: 'Auto clock-in on login', pattern: /auto.*attendance|clock.*in/i }
  ];

  for (const feature of realtimeFeatures) {
    if (feature.pattern.test(appContent)) {
      console.log(`✅ ${feature.name}`);
      results.passed++;
    } else {
      console.log(`⚠️  ${feature.name} - Pattern not found`);
      results.warnings++;
    }
  }

  // 7. Check Configuration Files
  console.log(`\n⚙️  Configuration Files`);
  console.log('-'.repeat(60));
  
  const configFiles = [
    { file: 'package.json', name: 'Frontend package.json' },
    { file: 'server/package.json', name: 'Backend package.json' },
    { file: '.env', name: 'Frontend .env' },
    { file: 'server/.env', name: 'Backend .env' },
    { file: 'tsconfig.json', name: 'TypeScript config' },
    { file: 'vite.config.ts', name: 'Vite config' }
  ];

  for (const config of configFiles) {
    if (fs.existsSync(config.file)) {
      console.log(`✅ ${config.name}`);
      results.passed++;
    } else {
      console.log(`❌ ${config.name} - MISSING`);
      results.failed++;
    }
  }

  // 8. Check Start Scripts
  console.log(`\n🚀 Start Scripts`);
  console.log('-'.repeat(60));
  
  const scripts = [
    'START_SYSTEM.bat',
    'STOP_SYSTEM.bat'
  ];

  for (const script of scripts) {
    if (fs.existsSync(script)) {
      console.log(`✅ ${script}`);
      results.passed++;
    } else {
      console.log(`❌ ${script} - MISSING`);
      results.failed++;
    }
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 VERIFICATION SUMMARY');
  console.log('='.repeat(60));
  console.log(`✅ Passed:   ${results.passed}`);
  console.log(`❌ Failed:   ${results.failed}`);
  console.log(`⚠️  Warnings: ${results.warnings}`);
  
  const total = results.passed + results.failed + results.warnings;
  const percentage = ((results.passed / total) * 100).toFixed(1);
  console.log(`\n📈 Completion: ${percentage}%`);

  if (results.failed === 0) {
    console.log('\n🎉 All critical requirements are met!');
  } else {
    console.log(`\n⚠️  ${results.failed} critical requirements need attention`);
  }

  console.log('\n' + '='.repeat(60));
}

verifyRequirements().catch(console.error);
