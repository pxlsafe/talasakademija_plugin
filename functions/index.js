/**
 * Import function triggers from their respective submodules:
 *
 * const {onCall} = require("firebase-functions/v2/https");
 * const {onDocumentWritten} = require("firebase-functions/v2/firestore");
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

const {onRequest} = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const functions = require('firebase-functions');
const admin = require('firebase-admin');
const users = require("./src/users");

// Initialize Firebase Admin once
if (!admin.apps.length) {
  admin.initializeApp();
}

// Create and deploy your first functions
// https://firebase.google.com/docs/functions/get-started

// exports.helloWorld = onRequest((request, response) => {
//   logger.info("Hello logs!", {structuredData: true});
//   response.send("Hello from Firebase!");
// });

// User management functions
const DEFAULT_PASSWORD = 'TalasAkademija2024';

exports.syncUsers = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
  }

  const adminRef = admin.database().ref(`admin/${context.auth.uid}`);
  const adminSnapshot = await adminRef.once('value');
  
  if (!adminSnapshot.val()) {
    throw new functions.https.HttpsError('permission-denied', 'Must be admin');
  }

  const { csvUsers } = data;
  const auth = admin.auth();
  const db = admin.database();

  try {
    const createPromises = csvUsers.map(async (user) => {
      try {
        const userRecord = await auth.createUser({
          email: user.email,
          password: DEFAULT_PASSWORD,
          displayName: `${user.name} ${user.surname}`.trim()
        });

        const userProfileKey = Buffer.from(user.email).toString('base64').replace(/[/+=]/g, '_');
        await db.ref(`userProfiles/${userProfileKey}`).set({
          email: user.email,
          name: user.name,
          surname: user.surname,
          createdAt: new Date().toISOString(),
          lastLogin: 'Nikad',
          status: 'pending'
        });

        return userRecord;
      } catch (error) {
        console.error('Error creating user:', error);
        if (error.code === 'auth/email-already-exists') {
          return null;
        }
        throw error;
      }
    });

    const results = await Promise.all(createPromises);
    const successfulCreations = results.filter(result => result !== null);
    
    return { 
      success: true,
      created: successfulCreations.length,
      total: csvUsers.length
    };
  } catch (error) {
    console.error('Sync users error:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

// Delete user function
exports.deleteUser = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
  }

  const adminRef = admin.database().ref(`admin/${context.auth.uid}`);
  const adminSnapshot = await adminRef.once('value');
  
  if (!adminSnapshot.val()) {
    throw new functions.https.HttpsError('permission-denied', 'Must be admin');
  }

  const { uid } = data;
  const auth = admin.auth();
  const db = admin.database();

  try {
    // Get user email before deletion
    const userRecord = await auth.getUser(uid);
    const userEmail = userRecord.email;
    
    // Delete from Authentication
    await auth.deleteUser(uid);
    
    // Delete from Database
    const userProfileKey = Buffer.from(userEmail).toString('base64').replace(/[/+=]/g, '_');
    await db.ref(`userProfiles/${userProfileKey}`).remove();
    
    // Delete from Admin if exists
    await db.ref(`admin/${uid}`).remove();

    return { success: true };
  } catch (error) {
    throw new functions.https.HttpsError('internal', error.message);
  }
});

exports.deleteAllUsers = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Morate biti prijavljeni');
  }

  const adminRef = admin.database().ref(`admin/${context.auth.uid}`);
  const adminSnapshot = await adminRef.once('value');
  
  if (!adminSnapshot.val()) {
    throw new functions.https.HttpsError('permission-denied', 'Morate biti administrator');
  }

  try {
    const auth = admin.auth();
    const db = admin.database();
    
    // Get all admin UIDs
    const adminsSnapshot = await db.ref('admin').once('value');
    const adminUids = Object.keys(adminsSnapshot.val() || {});

    // Get all users from Authentication
    const listUsersResult = await auth.listUsers();
    const nonAdminUsers = listUsersResult.users.filter(user => 
      !adminUids.includes(user.uid)
    );

    // Delete all user profiles from database first
    await db.ref('userProfiles').remove();

    // Delete users in batches
    const batchSize = 10;
    let deletedCount = 0;

    for (let i = 0; i < nonAdminUsers.length; i += batchSize) {
      const batch = nonAdminUsers.slice(i, i + batchSize);
      
      // Delete from Authentication
      const deletePromises = batch.map(user => auth.deleteUser(user.uid));
      await Promise.all(deletePromises);

      deletedCount += batch.length;

      // Add delay between batches
      if (i + batchSize < nonAdminUsers.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return { 
      success: true,
      deletedCount 
    };
  } catch (error) {
    console.error('Delete all users error:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

exports.createAdmin = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
  }

  const adminRef = admin.database().ref(`admin/${context.auth.uid}`);
  const adminSnapshot = await adminRef.once('value');
  
  if (!adminSnapshot.val()) {
    throw new functions.https.HttpsError('permission-denied', 'Must be admin');
  }

  const { email, password, name, surname } = data;
  const auth = admin.auth();
  const db = admin.database();

  try {
    // Create user in Authentication
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: `${name} ${surname}`.trim()
    });

    // Add to admin database
    await db.ref(`admin/${userRecord.uid}`).set(true);

    // Create user profile
    const userProfileKey = Buffer.from(email).toString('base64').replace(/[/+=]/g, '_');
    await db.ref(`userProfiles/${userProfileKey}`).set({
      email,
      name,
      surname,
      createdAt: new Date().toISOString(),
      lastLogin: 'Nikad',
      status: 'active'
    });

    return { success: true, uid: userRecord.uid };
  } catch (error) {
    console.error('Create admin error:', error);
    throw new functions.https.HttpsError('internal', error.message);
  }
});

exports.removeAdmin = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be logged in');
  }

  const { uid } = data;
  const auth = admin.auth();
  const db = admin.database();

  try {
    // Check if user is admin
    const adminRef = admin.database().ref(`admin`);
    const adminSnapshot = await adminRef.once('value');
    const admins = adminSnapshot.val() || {};
    
    // Prevent removing the last admin
    if (Object.keys(admins).length <= 1) {
      throw new functions.https.HttpsError('failed-precondition', 'Cannot remove the last admin');
    }

    // Get user email before deletion
    const userRecord = await auth.getUser(uid);
    const userEmail = userRecord.email;

    // Remove from all database locations
    const deletePromises = [
      db.ref(`admin/${uid}`).remove(),
      db.ref(`users/${uid}`).remove(),
      db.ref(`userProfiles/${Buffer.from(userEmail).toString('base64').replace(/[/+=]/g, '_')}`).remove()
    ];

    // Wait for all database deletions to complete
    await Promise.all(deletePromises);
    
    // Finally delete from Authentication
    await auth.deleteUser(uid);

    return { success: true };
  } catch (error) {
    console.error('Remove admin error:', error);
    throw new functions.https.HttpsError('internal', `Failed to remove admin: ${error.message}`);
  }
});
