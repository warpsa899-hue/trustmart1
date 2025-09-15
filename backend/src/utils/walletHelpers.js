exports.createWalletForNewUser = async (userId, userRole, session = null) => {
  console.log('Mock: Creating wallet for user:', userId, 'role:', userRole);
  return { balance: 0 };
};
