import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Employee from './models/Employee.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hr_management_system';

async function fixCriticalIssues() {
  try {
    console.log('🔧 Fixing Critical Issues...\n');
    console.log('='.repeat(70));

    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // FIX 1: Correct User Roles
    console.log('1️⃣  Fixing User Roles...');
    console.log('-'.repeat(70));

    // Fix hr@hrms.com - should be HR role
    const hrUser = await User.findOne({ email: 'hr@hrms.com' });
    if (hrUser) {
      if (hrUser.role !== 'HR') {
        hrUser.role = 'HR';
        hrUser.name = 'HR Manager';
        await hrUser.save();
        console.log('✅ Fixed: hr@hrms.com → Role: HR');
      } else {
        console.log('✅ Already correct: hr@hrms.com → Role: HR');
      }
    } else {
      // Create HR user if doesn't exist
      await User.create({
        name: 'HR Manager',
        email: 'hr@hrms.com',
        password: 'password123',
        role: 'HR',
        avatarUrl: 'https://ui-avatars.com/api/?name=HR+Manager&background=10b981&color=fff',
        isMfaSetup: false
      });
      console.log('✅ Created: hr@hrms.com → Role: HR');
    }

    // Verify all default users have correct roles
    const userRoleMap = {
      'admin@hrms.com': 'Admin',
      'hr@hrms.com': 'HR',
      'manager@hrms.com': 'Manager',
      'john.doe@hrms.com': 'Employee'
    };

    for (const [email, expectedRole] of Object.entries(userRoleMap)) {
      const user = await User.findOne({ email });
      if (user && user.role !== expectedRole) {
        user.role = expectedRole;
        await user.save();
        console.log(`✅ Fixed: ${email} → Role: ${expectedRole}`);
      }
    }

    // FIX 2: Remove duplicate/incorrect users
    console.log('\n2️⃣  Cleaning Up Duplicate Users...');
    console.log('-'.repeat(70));

    // Remove old company.com users if they exist
    const oldUsers = await User.find({ email: { $regex: '@company.com$' } });
    for (const user of oldUsers) {
      await user.deleteOne();
      console.log(`✅ Removed old user: ${user.email}`);
    }

    // FIX 3: Ensure employees have correct user references
    console.log('\n3️⃣  Fixing Employee-User References...');
    console.log('-'.repeat(70));

    const employees = await Employee.find();
    for (const employee of employees) {
      const user = await User.findOne({ email: employee.email });
      if (user && employee.userId?.toString() !== user._id.toString()) {
        employee.userId = user._id;
        await employee.save();
        console.log(`✅ Fixed employee-user link: ${employee.name}`);
      }
    }

    // FIX 4: Update employee roles to match their actual positions
    console.log('\n4️⃣  Updating Employee Roles...');
    console.log('-'.repeat(70));

    const johnEmployee = await Employee.findOne({ email: 'john.doe@hrms.com' });
    if (johnEmployee && johnEmployee.role !== 'DevOps Engineer') {
      johnEmployee.role = 'DevOps Engineer';
      await johnEmployee.save();
      console.log('✅ Updated John Doe role to: DevOps Engineer');
    }

    // Summary
    console.log('\n' + '='.repeat(70));
    console.log('📊 FIXES APPLIED');
    console.log('='.repeat(70));

    const allUsers = await User.find().sort({ email: 1 });
    console.log('\n👥 Current Users:');
    for (const user of allUsers) {
      console.log(`   ${user.name} (${user.email}) - Role: ${user.role}`);
    }

    console.log('\n✅ All critical issues fixed!');
    console.log('\n📋 Login Credentials:');
    console.log('   Admin:    admin@hrms.com / password123');
    console.log('   HR:       hr@hrms.com / password123');
    console.log('   Manager:  manager@hrms.com / password123');
    console.log('   Employee: john.doe@hrms.com / password123');
    console.log('\n   MFA Code: 123456');
    console.log('\n' + '='.repeat(70));

    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

fixCriticalIssues();
