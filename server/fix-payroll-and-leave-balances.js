/**
 * Fix Script: Payroll Records and Leave Balances
 * 
 * This script:
 * 1. Removes payroll records for non-existent employees
 * 2. Ensures all active employees have leave balances
 * 3. Generates payroll for existing employees only
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Employee from './models/Employee.js';
import PayrollRecord from './models/PayrollRecord.js';
import LeaveBalance from './models/LeaveBalance.js';
import Attendance from './models/Attendance.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hrms';

async function fixPayrollAndLeaveBalances() {
  try {
    console.log('🔧 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Step 1: Get all active employees
    console.log('📋 Fetching all active employees...');
    const employees = await Employee.find({ status: 'Active' });
    console.log(`✅ Found ${employees.length} active employees\n`);

    const employeeIds = employees.map(emp => emp._id.toString());
    console.log('Employee IDs:', employeeIds);

    // Step 2: Check and fix leave balances
    console.log('\n📊 Checking leave balances...');
    for (const employee of employees) {
      const existingBalance = await LeaveBalance.findOne({ employeeId: employee._id });
      
      if (!existingBalance) {
        console.log(`  ⚠️  No leave balance for ${employee.name}, creating...`);
        await LeaveBalance.create({
          employeeId: employee._id,
          balances: [
            { type: 'Annual', total: 999, used: 0, pending: 0 },
            { type: 'Sick', total: 999, used: 0, pending: 0 },
            { type: 'Casual', total: 999, used: 0, pending: 0 },
            { type: 'Unpaid', total: 999, used: 0, pending: 0 }
          ]
        });
        console.log(`  ✅ Created leave balance for ${employee.name}`);
      } else {
        console.log(`  ✅ Leave balance exists for ${employee.name}`);
      }
    }

    // Step 3: Clean up payroll records for non-existent employees
    console.log('\n🧹 Cleaning up payroll records...');
    const allPayroll = await PayrollRecord.find();
    console.log(`  Found ${allPayroll.length} payroll records`);

    let deletedCount = 0;
    for (const payroll of allPayroll) {
      const employeeId = payroll.employeeId.toString();
      if (!employeeIds.includes(employeeId)) {
        console.log(`  ❌ Deleting payroll for non-existent employee: ${employeeId}`);
        await PayrollRecord.deleteOne({ _id: payroll._id });
        deletedCount++;
      }
    }
    console.log(`  ✅ Deleted ${deletedCount} invalid payroll records`);

    // Step 4: Generate payroll for last month if missing
    console.log('\n💰 Checking payroll for last month...');
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    const month = lastMonth.getMonth();
    const year = lastMonth.getFullYear();

    console.log(`  Checking for ${lastMonth.toLocaleString('default', { month: 'long' })} ${year}...`);

    for (const employee of employees) {
      const existingPayroll = await PayrollRecord.findOne({
        employeeId: employee._id,
        month: month,
        year: year
      });

      if (!existingPayroll) {
        console.log(`  ⚠️  No payroll for ${employee.name}, generating...`);

        // Calculate payroll
        const grossPay = employee.salary / 12;
        const basic = grossPay * 0.5;
        const hra = basic * 0.4;
        const special = grossPay - basic - hra;

        // Get absence days
        const startDate = new Date(year, month, 1);
        const endDate = new Date(year, month + 1, 0);
        
        const absenceRecords = await Attendance.find({
          employeeId: employee._id,
          date: {
            $gte: startDate.toISOString().split('T')[0],
            $lte: endDate.toISOString().split('T')[0]
          },
          status: 'Absent'
        });

        const absentDays = absenceRecords.length;
        const absenceDeduction = absentDays * (grossPay / 22);
        const providentFund = basic * 0.12;
        const tax = grossPay > 5000 ? (grossPay - 5000) * 0.1 : 0;
        const totalDeductions = absenceDeduction + providentFund + tax;
        const netPay = grossPay - totalDeductions;

        await PayrollRecord.create({
          employeeId: employee._id,
          month: month,
          year: year,
          basic: parseFloat(basic.toFixed(2)),
          allowances: {
            hra: parseFloat(hra.toFixed(2)),
            special: parseFloat(special.toFixed(2))
          },
          deductions: {
            tax: parseFloat(tax.toFixed(2)),
            providentFund: parseFloat(providentFund.toFixed(2)),
            absence: parseFloat(absenceDeduction.toFixed(2))
          },
          grossPay: parseFloat(grossPay.toFixed(2)),
          netPay: parseFloat(netPay.toFixed(2)),
          status: 'Generated'
        });

        console.log(`  ✅ Generated payroll for ${employee.name}: $${netPay.toFixed(2)}`);
      } else {
        console.log(`  ✅ Payroll exists for ${employee.name}`);
      }
    }

    // Step 5: Summary
    console.log('\n╔══════════════════════════════════════════════════════════════╗');
    console.log('║                    FIX SUMMARY                               ║');
    console.log('╚══════════════════════════════════════════════════════════════╝');
    
    const finalLeaveBalances = await LeaveBalance.countDocuments();
    const finalPayroll = await PayrollRecord.countDocuments();
    
    console.log(`\n✅ Active Employees: ${employees.length}`);
    console.log(`✅ Leave Balances: ${finalLeaveBalances}`);
    console.log(`✅ Payroll Records: ${finalPayroll}`);
    console.log(`✅ Deleted Invalid Payroll: ${deletedCount}`);
    
    console.log('\n🎉 All fixes applied successfully!');
    console.log('\n📝 Next Steps:');
    console.log('   1. Restart your frontend and backend');
    console.log('   2. Login and check Dashboard - "Total Leaves Taken" should show correct count');
    console.log('   3. Check Payroll page - should show only existing employees');
    console.log('   4. Check notifications - should link to "My Leaves" not "Leave Requests"');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  }
}

// Run the fix
fixPayrollAndLeaveBalances();
