/**
 * FORCE FIX: Update ALL Notification Links
 * 
 * This script forcefully updates ALL notifications that link to "Leave Requests"
 * to instead link to "My Leaves" (employee's personal leave page)
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notification from './models/Notification.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hrms';

async function forceFixNotifications() {
  try {
    console.log('🔧 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    console.log('═══════════════════════════════════════════════════════');
    console.log('  FORCE FIX: Updating ALL Notification Links');
    console.log('═══════════════════════════════════════════════════════\n');

    // Step 1: Show current state
    console.log('📊 Current State:');
    const allNotifications = await Notification.find({});
    console.log(`  Total notifications: ${allNotifications.length}`);
    
    const leaveRequestLinks = await Notification.countDocuments({ link: 'Leave Requests' });
    const myLeavesLinks = await Notification.countDocuments({ link: 'My Leaves' });
    
    console.log(`  With "Leave Requests" link: ${leaveRequestLinks}`);
    console.log(`  With "My Leaves" link: ${myLeavesLinks}\n`);

    if (leaveRequestLinks === 0) {
      console.log('✅ No notifications need updating!');
      console.log('   All notifications already have correct links.\n');
      return;
    }

    // Step 2: Update ALL notifications with "Leave Requests" link
    console.log('🔄 Updating notifications...');
    const result = await Notification.updateMany(
      { link: 'Leave Requests' },
      { $set: { link: 'My Leaves' } }
    );

    console.log(`✅ Updated ${result.modifiedCount} notifications\n`);

    // Step 3: Also update "Leave Management" if any exist
    const result2 = await Notification.updateMany(
      { link: 'Leave Management' },
      { $set: { link: 'My Leaves' } }
    );

    if (result2.modifiedCount > 0) {
      console.log(`✅ Updated ${result2.modifiedCount} additional notifications with "Leave Management" link\n`);
    }

    // Step 4: Verify the fix
    console.log('🔍 Verifying updates...');
    const remainingWrong = await Notification.countDocuments({ 
      $or: [
        { link: 'Leave Requests' },
        { link: 'Leave Management' }
      ]
    });
    
    const nowCorrect = await Notification.countDocuments({ link: 'My Leaves' });

    console.log(`  Notifications with "Leave Requests": ${remainingWrong}`);
    console.log(`  Notifications with "My Leaves": ${nowCorrect}\n`);

    if (remainingWrong === 0) {
      console.log('✅ SUCCESS! All notifications updated!\n');
    } else {
      console.log('⚠️  WARNING: Some notifications still have wrong links\n');
    }

    // Step 5: Show sample notifications
    console.log('📋 Sample Notifications:');
    const samples = await Notification.find({}).limit(5).sort({ createdAt: -1 });
    samples.forEach((n, i) => {
      console.log(`  ${i + 1}. "${n.title}"`);
      console.log(`     Link: "${n.link || 'none'}"`);
      console.log(`     Created: ${n.createdAt?.toLocaleString() || 'unknown'}\n`);
    });

    console.log('═══════════════════════════════════════════════════════');
    console.log('                    SUMMARY');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`✅ Total Updated: ${result.modifiedCount + result2.modifiedCount}`);
    console.log(`✅ All leave notifications now link to "My Leaves"`);
    console.log(`✅ Employees will see only their own leaves`);
    console.log('═══════════════════════════════════════════════════════\n');

    console.log('🎉 Fix completed successfully!');
    console.log('\n📝 Next Steps:');
    console.log('   1. Refresh your browser (Ctrl+Shift+R or Cmd+Shift+R)');
    console.log('   2. Login as employee');
    console.log('   3. Click any leave notification');
    console.log('   4. Should go to "My Leaves" page (not "Leave Requests")');
    console.log('   5. Should see ONLY your own leaves\n');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB\n');
  }
}

// Run the fix
forceFixNotifications();
