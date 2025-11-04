/**
 * Backfill Attendance Script
 * 
 * This script creates attendance records for all employees for a specified date range.
 * Useful for:
 * - Setting up historical attendance data
 * - Filling in missing attendance records
 * - Creating attendance for the current month
 * 
 * Usage:
 *   node server/scripts/backfill-attendance.js
 *   node server/scripts/backfill-attendance.js 2025-10-01 2025-10-31
 */

import dotenv from 'dotenv';
import connectDB from '../config/database.js';
import { backfillAttendanceRecords } from '../jobs/dailyAttendanceJob.js';

// Load environment variables from parent directory
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

// Get command line arguments
const args = process.argv.slice(2);

// Default to current month if no dates provided
const getDefaultDateRange = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  
  // First day of current month
  const startDate = new Date(year, month, 1);
  const startDateString = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
  
  // Today
  const endDateString = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  
  return { startDateString, endDateString };
};

const runBackfill = async () => {
  try {
    console.log('╔══════════════════════════════════════════════════════════════════════════════╗');
    console.log('║                    ATTENDANCE BACKFILL SCRIPT                                ║');
    console.log('╚══════════════════════════════════════════════════════════════════════════════╝\n');
    
    // Connect to database
    console.log('🔄 Connecting to MongoDB...');
    await connectDB();
    console.log('✅ Connected to MongoDB\n');
    
    // Get date range
    let startDate, endDate;
    
    if (args.length >= 2) {
      startDate = args[0];
      endDate = args[1];
      console.log(`📅 Using provided date range: ${startDate} to ${endDate}\n`);
    } else {
      const defaultRange = getDefaultDateRange();
      startDate = defaultRange.startDateString;
      endDate = defaultRange.endDateString;
      console.log(`📅 Using default date range (current month): ${startDate} to ${endDate}\n`);
    }
    
    // Validate date format
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      console.error('❌ Invalid date format. Use YYYY-MM-DD');
      process.exit(1);
    }
    
    // Validate date range
    if (new Date(startDate) > new Date(endDate)) {
      console.error('❌ Start date must be before or equal to end date');
      process.exit(1);
    }
    
    // Run backfill
    console.log('🔄 Starting backfill process...\n');
    const result = await backfillAttendanceRecords(startDate, endDate);
    
    if (result.success) {
      console.log('\n╔══════════════════════════════════════════════════════════════════════════════╗');
      console.log('║                         ✅ BACKFILL COMPLETED                                ║');
      console.log('╚══════════════════════════════════════════════════════════════════════════════╝\n');
      console.log(`📊 Summary:`);
      console.log(`   Date Range: ${startDate} to ${endDate}`);
      console.log(`   Records Created: ${result.totalCreated}`);
      console.log(`   Records Skipped: ${result.totalSkipped} (already existed)`);
      console.log(`   Total Days: ${result.results.length}`);
      console.log('');
      
      // Show daily breakdown
      console.log('📋 Daily Breakdown:');
      result.results.forEach(day => {
        const status = day.success ? '✅' : '❌';
        console.log(`   ${status} ${day.date}: Created ${day.created || 0}, Skipped ${day.skipped || 0}`);
      });
      
      console.log('\n✅ All attendance records have been created!');
      console.log('💡 Employees can now see their attendance history in the app.\n');
    } else {
      console.error('\n❌ Backfill failed:', result.error);
      process.exit(1);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Script error:', error);
    process.exit(1);
  }
};

// Run the script
runBackfill();
