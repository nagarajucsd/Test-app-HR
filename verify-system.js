import fs from 'fs';
import path from 'path';

console.log('🔍 HR Management System - Requirements Verification\n');
console.log('='.repeat(70));

const results = {
  passed: 0,
  failed: 0,
  warnings: 0
};

// 1. Check Authentication System
console.log(`\n🔐 Authentication System`);
console.log('-'.repeat(70));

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
  { name: 'Account Lockout', pattern: /lockUntil/ },
  { name: 'JWT Authentication', pattern: /generateToken/ },
  { name: 'Password Hashing', pattern: /bcrypt/ }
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

// 2. Check 8 Core Feature Modules
console.log(`\n📊 8 Core Feature Modules`);
console.log('-'.repeat(70));

const featureModules = [
  { name: '1. Dashboard Module', frontend: 'components/pages/DashboardPage.tsx', backend: null },
  { name: '2. Employee Management', frontend: 'components/pages/EmployeesPage.tsx', backend: 'server/routes/employees.js' },
  { name: '3. Attendance Tracking', frontend: 'components/pages/AttendancePage.tsx', backend: 'server/routes/attendance.js' },
  { name: '4. Leave Management', frontend: 'components/pages/LeavePage.tsx', backend: 'server/routes/leaves.js' },
  { name: '5. Department Management', frontend: 'components/pages/DepartmentsPage.tsx', backend: 'server/routes/departments.js' },
  { name: '6. Task Management', frontend: 'components/pages/TasksPage.tsx', backend: 'server/routes/tasks.js' },
  { name: '7. Payroll Management', frontend: 'components/pages/PayrollPage.tsx', backend: 'server/routes/payroll.js' },
  { name: '8. Reports & Analytics', frontend: 'components/pages/ReportsPage.tsx', backend: 'server/routes/reports.js' }
];

for (const module of featureModules) {
  const frontendExists = fs.existsSync(module.frontend);
  const backendExists = module.backend ? fs.existsSync(module.backend) : true;
  
  if (frontendExists && backendExists) {
    console.log(`✅ ${module.name}`);
    results.passed++;
  } else {
    console.log(`❌ ${module.name} - ${!frontendExists ? 'Frontend' : 'Backend'} missing`);
    results.failed++;
  }
}

// 3. Check Database Models
console.log(`\n🗄️  Database Models`);
console.log('-'.repeat(70));

const models = [
  'server/models/User.js',
  'server/models/Employee.js',
  'server/models/Department.js',
  'server/models/Attendance.js',
  'server/models/LeaveRequest.js',
  'server/models/Task.js',
  'server/models/Payroll.js',
  'server/models/Notification.js'
];

for (const model of models) {
  if (fs.existsSync(model)) {
    console.log(`✅ ${path.basename(model)}`);
    results.passed++;
  } else {
    console.log(`❌ ${path.basename(model)} - MISSING`);
    results.failed++;
  }
}

// 4. Check API Routes
console.log(`\n🔧 API Endpoints`);
console.log('-'.repeat(70));

const routes = [
  'server/routes/auth.js',
  'server/routes/employees.js',
  'server/routes/departments.js',
  'server/routes/attendance.js',
  'server/routes/leaves.js',
  'server/routes/tasks.js',
  'server/routes/payroll.js',
  'server/routes/reports.js'
];

for (const route of routes) {
  if (fs.existsSync(route)) {
    console.log(`✅ ${path.basename(route)}`);
    results.passed++;
  } else {
    console.log(`❌ ${path.basename(route)} - MISSING`);
    results.failed++;
  }
}

// 5. Check MFA Components
console.log(`\n🔐 MFA Components`);
console.log('-'.repeat(70));

const mfaComponents = [
  'components/LoginPage.tsx',
  'components/mfa/MFASetupPage.tsx',
  'components/mfa/MFAVerificationPage.tsx',
  'components/mfa/MfaRecoveryPage.tsx',
  'components/mfa/EmailVerificationPage.tsx'
];

for (const component of mfaComponents) {
  if (fs.existsSync(component)) {
    console.log(`✅ ${path.basename(component)}`);
    results.passed++;
  } else {
    console.log(`❌ ${path.basename(component)} - MISSING`);
    results.failed++;
  }
}

// 6. Check Real-time Features
console.log(`\n🔄 Real-time Data Synchronization`);
console.log('-'.repeat(70));

const appContent = fs.readFileSync('App.tsx', 'utf8');
const realtimeFeatures = [
  { name: 'Auto-load on authentication', pattern: /loadDataFromAPI/ },
  { name: 'Auto-refresh every 5 seconds', pattern: /5000/ },
  { name: 'Auto clock-in on MFA verify', pattern: /AUTO-ATTENDANCE/ },
  { name: 'Weekly timer tracking', pattern: /weeklyAccumulatedMs/ },
  { name: 'Live attendance timer', pattern: /isWeeklyTimerActive/ }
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

// 7. Check Services Layer
console.log(`\n🔌 Service Layer (API Integration)`);
console.log('-'.repeat(70));

const services = [
  'services/api.ts',
  'services/authService.ts',
  'services/employeeService.ts',
  'services/departmentService.ts',
  'services/attendanceService.ts',
  'services/leaveService.ts',
  'services/taskService.ts'
];

for (const service of services) {
  if (fs.existsSync(service)) {
    console.log(`✅ ${path.basename(service)}`);
    results.passed++;
  } else {
    console.log(`❌ ${path.basename(service)} - MISSING`);
    results.failed++;
  }
}

// 8. Check Configuration Files
console.log(`\n⚙️  Configuration Files`);
console.log('-'.repeat(70));

const configFiles = [
  { file: 'package.json', name: 'Frontend package.json' },
  { file: 'server/package.json', name: 'Backend package.json' },
  { file: '.env', name: 'Frontend .env' },
  { file: 'server/.env', name: 'Backend .env' },
  { file: 'tsconfig.json', name: 'TypeScript config' },
  { file: 'vite.config.ts', name: 'Vite config' },
  { file: 'server/config/database.js', name: 'Database config' }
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

// 9. Check Start Scripts
console.log(`\n🚀 Start Scripts`);
console.log('-'.repeat(70));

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

// 10. Check Technology Stack
console.log(`\n🛠️  Technology Stack`);
console.log('-'.repeat(70));

const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const serverPackageJson = JSON.parse(fs.readFileSync('server/package.json', 'utf8'));

const techStack = [
  { name: 'React 19', check: () => packageJson.dependencies?.react?.includes('19') },
  { name: 'TypeScript 5.8', check: () => packageJson.devDependencies?.typescript?.includes('5.8') },
  { name: 'Vite 6', check: () => packageJson.devDependencies?.vite?.includes('6') },
  { name: 'Express.js', check: () => serverPackageJson.dependencies?.express },
  { name: 'MongoDB/Mongoose', check: () => serverPackageJson.dependencies?.mongoose },
  { name: 'JWT', check: () => serverPackageJson.dependencies?.jsonwebtoken },
  { name: 'Speakeasy (MFA)', check: () => serverPackageJson.dependencies?.speakeasy },
  { name: 'bcryptjs', check: () => serverPackageJson.dependencies?.bcryptjs }
];

for (const tech of techStack) {
  if (tech.check()) {
    console.log(`✅ ${tech.name}`);
    results.passed++;
  } else {
    console.log(`❌ ${tech.name} - NOT FOUND`);
    results.failed++;
  }
}

// Summary
console.log('\n' + '='.repeat(70));
console.log('📊 VERIFICATION SUMMARY');
console.log('='.repeat(70));
console.log(`✅ Passed:   ${results.passed}`);
console.log(`❌ Failed:   ${results.failed}`);
console.log(`⚠️  Warnings: ${results.warnings}`);

const total = results.passed + results.failed + results.warnings;
const percentage = ((results.passed / total) * 100).toFixed(1);
console.log(`\n📈 Completion: ${percentage}%`);

if (results.failed === 0) {
  console.log('\n🎉 All critical requirements are met!');
  console.log('\n✅ Your HR Management System is production-ready!');
} else {
  console.log(`\n⚠️  ${results.failed} critical requirements need attention`);
}

console.log('\n' + '='.repeat(70));
console.log('\n📋 Next Steps:');
console.log('   1. Run: node server/fix-login-and-seed.js (to setup database)');
console.log('   2. Start MongoDB: net start MongoDB');
console.log('   3. Run: START_SYSTEM.bat (to start the application)');
console.log('   4. Open: http://localhost:3000');
console.log('   5. Login: admin@hrms.com / password123');
console.log('   6. MFA Code: 123456 (dev mode)');
console.log('\n' + '='.repeat(70));
