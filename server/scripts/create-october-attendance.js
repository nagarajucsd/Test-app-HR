/**
 * Create October 2025 Attendance Records
 * 
 * This script creates attendance records for all employees for October 2025
 * to match the screenshot showing attendance history.
 */

import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import connectDB from '../config/database.js';
import Employee from '../models/Employee.js';
import Attendance from '../models/Attendance.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const createOctoberAttendance = async () => {
  try {
    console.log('╔══════════════════════════════════════════════════════════════════════════════╗');
    console.log('║              CREATE OCTOBER 2025 ATTENDANCE RECORDS                          ║');
    console.log('╚══════════════════════════════════════════════════════════════════════════════╝\n');
    
    // Connect to database
    console.log('🔄 Connecting to MongoDB...');
    await connectDB();
    console.log('✅ Connected to MongoDB\n');
    
    // Get all employees
    console.log('👥 Fetching employees...');
    const employees = await Employee.find({});
    console.log(`✅ Found ${employees.length} employees\n`);
    
    if (employees.length === 0) {
      console.log('⚠️  No employees found in database');
      console.log('💡 Please run the seed script first: node server/fix-login-and-seed.js\n');
      process.exit(0);
    }
    
    // Show employees
    console.log('📋 Employees:');
    employees.forEach((emp, index) => {
      console.log(`   ${index + 1}. ${emp.name} (${emp.email})`);
    });
    console.log('');
    
    // October 2025 dates (from screenshot)
    const octoberDates = [
      { date: '2025-10-22', clockIn: '08:25 AM', clockOut: '05:46 PM', workHours: '09:21:00' },
      { date: '2025-10-23', clockIn: '09:31 AM', clockOut: '05:30 PM', workHours: '07:59:00' },
      { date: '2025-10-26', clockIn: '09:04 AM', clockOut: '05:44 PM', workHours: '08:40:00' },
      { date: '2025-10-27', clockIn: '09:53 AM', clockOut: '05:32 PM', workHours: '07:39:00' },
      { date: '2025-10-28', clockIn: '09:11 AM', clockOut: '05:01 PM', workHours: '07:50:00' },
      { date: '2025-10-29', clockIn: '08:38 AM', clockOut: '05:56 PM', workHours: '09:18:00' },
      { date: '2025-10-31', clockIn: '08:57 AM', clockOut: null, workHours: null }
    ];
    
    console.log('📅 Creating attendance records for October 2025...\n');
    
    let totalCreated = 0;
    let totalSkipped = 0;
    
    for (const employee of employees) {
      console.log(`\n👤 Processing: ${employee.name}`);
      
      for (const dateInfo of octoberDates) {
        // Check if record exists
        const existing = await Attendance.findOne({
          employeeId: employee._id,
          date: dateInfo.date
        });
        
        if (existing) {
          console.log(`   ⏭️  ${dateInfo.date}: Already exists`);
          totalSkipped++;
          continue;
        }
        
        // Calculate timestamps
        const [time, modifier] = dateInfo.clockIn.split(' ');
        let [hours, minutes] = time.split(':').map(Number);
        if (modifier === 'PM' && hours < 12) hours += 12;
        if (modifier === 'AM' && hours === 12) hours = 0;
        
        const [year, month, day] = dateInfo.date.split('-').map(Number);
        const clockInTimestamp = new Date(year, month - 1, day, hours, minutes);
        
        let clockOutTimestamp = null;
        if (dateInfo.clockOut) {
          const [outTime, outModifier] = dateInfo.clockOut.split(' ');
          let [outHours, outMinutes] = outTime.split(':').map(Number);
          if (outModifier === 'PM' && outHours < 12) outHours += 12;
          if (outModifier === 'AM' && outHours === 12) outHours = 0;
          clockOutTimestamp = new Date(year, month - 1, day, outHours, outMinutes);
        }
        
        // Calculate work minutes
        let workMinutes = 0;
        if (dateInfo.workHours) {
          const [h, m, s] = dateInfo.workHours.split(':').map(Number);
          workMinutes = h * 60 + m;
        }
        
        // Create record
        await Attendance.create({
          employeeId: employee._id,
          date: dateInfo.date,
          status: 'Present',
          clockIn: dateInfo.clockIn,
          clockInTimestamp: clockInTimestamp,
          clockOut: dateInfo.clockOut,
          clockOutTimestamp: clockOutTimestamp,
          workHours: dateInfo.workHours,
          workMinutes: workMinutes
        });
        
        console.log(`   ✅ ${dateInfo.date}: Created (${dateInfo.clockIn} - ${dateInfo.clockOut || '--:--'})`);
        totalCreated++;
      }
    }
    
    console.log('\n╔══════════════════════════════════════════════════════════════════════════════╗');
    console.log('║                         ✅ COMPLETED                                         ║');
    console.log('╚══════════════════════════════════════════════════════════════════════════════╝\n');
    console.log(`📊 Summary:`);
    console.log(`   Employees Processed: ${employees.length}`);
    console.log(`   Records Created: ${totalCreated}`);
    console.log(`   Records Skipped: ${totalSkipped} (already existed)`);
    console.log(`   Dates Processed: ${octoberDates.length}`);
    console.log('');
    console.log('✅ October 2025 attendance records have been created!');
    console.log('💡 Employees can now see their attendance history in the app.\n');
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Script error:', error);
    process.exit(1);
  }
};

// Run the script
createOctoberAttendance();
