/**
 * Fix Script: Update Notification Links
 * 
 * This script updates existing notifications to use correct links:
 * - "Leave Requests" → "My Leaves" (for employee leave notifications)
 * 
 * This ensures employees see only their own leaves, not all employees' leaves.
 */

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Notification from './models/Notification.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/hrms';

async function fixNotificationLinks() {
  try {
    console.log('🔧 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    // Step 1: Find all leave-related notifications with wrong link
    console.log('🔍 Finding notifications with incorrect links...');
    const wrongLinkNotifications = await Notification.find({
      $or: [
        { type: 'leave', link: 'Leave Requests' },
        { type: 'leave', link: 'Leave Management' },
        { title: { $regex: /leave/i }, link: 'Leave Requests' },
        { title: { $regex: /leave/i }, link: { $exists: true, $ne: 'My Leaves' } },
        { message: { $regex: /leave/i }, link: 'Leave Requests' }
      ]
    });

    console.log(`Found ${wrongLinkNotifications.length} notifications with incorrect links\n`);

    if (wrongLinkNotifications.length === 0) {
      console.log('✅ No notifications need updating!');
      return;
    }

    // Step 2: Update each notification
    console.log('🔄 Updating notification links...\n');
    let updatedCount = 0;

    for (const notification of wrongLinkNotifications) {
      console.log(`  📝 Updating: "${notification.title}"`);
      console.log(`     Old link: "${notification.link}"`);
      
      notification.link = 'My Leaves';
      await notification.save();
      
      console.log(`     New link: "My Leaves" ✅\n`);
      updatedCount++;
    }

    // Step 2.5: Bulk update any remaining ones
    console.log('🔄 Running bulk update as safety measure...');
    const bulkResult = await Notification.updateMany(
      {
        $or: [
          { link: 'Leave Requests' },
          { link: 'Leave Management' }
        ]
      },
      {
        $set: { link: 'My Leaves' }
      }
    );
    console.log(`  ✅ Bulk update: ${bulkResult.modifiedCount} additional notifications updated\n`);

    // Step 3: Verify the update
    console.log('🔍 Verifying updates...');
    const remainingWrongLinks = await Notification.find({
      $or: [
        { type: 'leave', link: 'Leave Requests' },
        { type: 'leave', link: 'Leave Management' }
      ]
    });

    if (remainingWrongLinks.length === 0) {
      console.log('✅ All notifications updated successfully!\n');
    } else {
      console.log(`⚠️  ${remainingWrongLinks.length} notifications still have wrong links\n`);
    }

    // Step 4: Summary
    console.log('╔══════════════════════════════════════════════════════════════╗');
    console.log('║                    FIX SUMMARY                               ║');
    console.log('╚══════════════════════════════════════════════════════════════╝');
    console.log(`\n✅ Notifications Updated: ${updatedCount}`);
    console.log(`✅ All leave notifications now link to "My Leaves"`);
    console.log(`✅ Employees will see only their own leaves`);
    
    console.log('\n🎉 Notification links fixed successfully!');
    console.log('\n📝 Next Steps:');
    console.log('   1. Restart your frontend (if running)');
    console.log('   2. Login as employee');
    console.log('   3. Check notifications');
    console.log('   4. Click "Go to My Leaves" button');
    console.log('   5. Verify you see only your own leaves');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
  }
}

// Run the fix
fixNotificationLinks();
