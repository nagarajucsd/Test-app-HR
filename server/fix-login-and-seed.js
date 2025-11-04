import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import Employee from './models/Employee.js';
import Department from './models/Department.js';
import Attendance from './models/Attendance.js';
import LeaveRequest from './models/LeaveRequest.js';
import Task from './models/Task.js';
import Payroll from './models/Payroll.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hr_management_system';

// Default users as per specification
const defaultUsers = [
    {
        name: 'Admin User',
        email: 'admin@hrms.com',
        password: 'password123',
        role: 'Admin',
        avatarUrl: 'https://ui-avatars.com/api/?name=Admin+User&background=3b82f6&color=fff',
        isMfaSetup: false
    },
    {
        name: 'HR Manager',
        email: 'hr@hrms.com',
        password: 'password123',
        role: 'HR',
        avatarUrl: 'https://ui-avatars.com/api/?name=HR+Manager&background=10b981&color=fff',
        isMfaSetup: false
    },
    {
        name: 'Department Manager',
        email: 'manager@hrms.com',
        password: 'password123',
        role: 'Manager',
        avatarUrl: 'https://ui-avatars.com/api/?name=Department+Manager&background=f59e0b&color=fff',
        isMfaSetup: false
    },
    {
        name: 'John Doe',
        email: 'john.doe@hrms.com',
        password: 'password123',
        role: 'Employee',
        avatarUrl: 'https://ui-avatars.com/api/?name=John+Doe&background=8b5cf6&color=fff',
        isMfaSetup: false
    }
];

async function fixLoginAndSeed() {
    try {
        console.log('🔄 Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB\n');

        // Step 1: Ensure default users exist with correct credentials
        console.log('👥 Checking and fixing default users...');
        for (const userData of defaultUsers) {
            let user = await User.findOne({ email: userData.email });

            if (user) {
                console.log(`   ℹ️  User ${userData.email} exists`);
                // Update password to ensure it's correct
                user.password = userData.password;
                user.isMfaSetup = false;
                user.loginAttempts = 0;
                user.lockUntil = null;
                user.isActive = true;
                await user.save();
                console.log(`   ✅ Updated ${userData.email} - Password reset, MFA disabled, account unlocked`);
            } else {
                user = await User.create(userData);
                console.log(`   ✅ Created ${userData.email}`);
            }
        }

        // Step 2: Ensure Engineering department exists
        console.log('\n🏢 Checking departments...');
        let engineeringDept = await Department.findOne({ name: 'Engineering' });
        if (!engineeringDept) {
            engineeringDept = await Department.create({
                name: 'Engineering',
                description: 'Software development and engineering team',
                createdAt: new Date()
            });
            console.log('   ✅ Created Engineering department');
        } else {
            console.log('   ℹ️  Engineering department exists');
        }

        // Step 3: Ensure John Doe employee exists
        console.log('\n👤 Checking employees...');
        const johnUser = await User.findOne({ email: 'john.doe@hrms.com' });
        if (johnUser) {
            let johnEmployee = await Employee.findOne({ email: 'john.doe@hrms.com' });
            if (!johnEmployee) {
                // Check if EMP001 exists and find next available ID
                let employeeId = 'EMP001';
                let existingEmp = await Employee.findOne({ employeeId });
                if (existingEmp) {
                    const allEmployees = await Employee.find().sort({ employeeId: -1 }).limit(1);
                    if (allEmployees.length > 0) {
                        const lastId = parseInt(allEmployees[0].employeeId.replace('EMP', ''));
                        employeeId = `EMP${String(lastId + 1).padStart(3, '0')}`;
                    }
                }

                johnEmployee = await Employee.create({
                    employeeId,
                    userId: johnUser._id,
                    name: 'John Doe',
                    email: 'john.doe@hrms.com',
                    phone: '+1 (555) 123-4567',
                    departmentId: engineeringDept._id,
                    role: 'Software Engineer',
                    joinDate: new Date('2024-01-15'),
                    status: 'Active',
                    employeeType: 'Permanent',
                    salary: 75000,
                    avatarUrl: 'https://ui-avatars.com/api/?name=John+Doe&background=8b5cf6&color=fff'
                });
                console.log(`   ✅ Created John Doe employee record (${employeeId})`);
            } else {
                console.log('   ℹ️  John Doe employee exists');
            }
        }

        // Step 4: Check attendance records
        console.log('\n📅 Checking attendance records...');
        const attendanceCount = await Attendance.countDocuments();
        console.log(`   ℹ️  Found ${attendanceCount} attendance records`);

        // Step 5: Check leave requests
        console.log('\n🏖️  Checking leave requests...');
        const leaveCount = await LeaveRequest.countDocuments();
        console.log(`   ℹ️  Found ${leaveCount} leave requests`);

        // Step 6: Check tasks
        console.log('\n✅ Checking tasks...');
        const taskCount = await Task.countDocuments();
        console.log(`   ℹ️  Found ${taskCount} tasks`);

        // Step 7: Check payroll
        console.log('\n💰 Checking payroll records...');
        const payrollCount = await Payroll.countDocuments();
        console.log(`   ℹ️  Found ${payrollCount} payroll records`);

        console.log('\n✅ Login fix and seed complete!');
        console.log('\n📋 Login Credentials:');
        console.log('   Admin:    admin@hrms.com / password123');
        console.log('   HR:       hr@hrms.com / password123');
        console.log('   Manager:  manager@hrms.com / password123');
        console.log('   Employee: john.doe@hrms.com / password123');
        console.log('\n   MFA Code (dev mode): 123456');

        await mongoose.connection.close();
        console.log('\n✅ Database connection closed');
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

fixLoginAndSeed();
