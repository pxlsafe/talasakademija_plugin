const admin = require('firebase-admin');

const isAdmin = async (uid) => {
  const snapshot = await admin.database().ref(`admin/${uid}`).once("value");
  return snapshot.val() === true;
};

exports.syncUsers = async (data, context) => {
  if (!context.auth || !(await isAdmin(context.auth.uid))) {
    throw new Error('Unauthorized');
  }

  const { csvUsers } = data; 
  const auth = admin.auth();

  const existingUsers = await auth.listUsers();
  const existingEmails = new Set(existingUsers.users.map(u => u.email));

  const usersToAdd = csvUsers.filter(user => !existingEmails.has(user.email));
  
  const usersToDelete = existingUsers.users
    .filter(user => !csvUsers.some(csvUser => csvUser.email === user.email));

  const createPromises = usersToAdd.map(user => 
    auth.createUser({
      email: user.email,
      password: 'TalasAkademija2024'
    })
  );

  const deletePromises = usersToDelete.map(user =>
    auth.deleteUser(user.uid)
  );

  await Promise.all([...createPromises, ...deletePromises]);

  return {
    added: usersToAdd.length,
    deleted: usersToDelete.length,
    skipped: csvUsers.length - usersToAdd.length
  };
};