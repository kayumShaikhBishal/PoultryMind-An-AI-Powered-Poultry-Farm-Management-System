// Single source for the JWT secret. Set JWT_SECRET in backend/.env for any real deployment.
if (!process.env.JWT_SECRET) {
  console.warn('WARNING: JWT_SECRET is not set in backend/.env. Using an insecure development default.');
}
module.exports = process.env.JWT_SECRET || 'poultrymind_dev_only_secret_change_me';
