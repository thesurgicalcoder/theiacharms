const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const users = require('../db/users');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sign } = require('../utils/jwt');
const { logActivity } = require('../utils/activity');
const env = require('../config/env');

const strongEnough = (p) => typeof p === 'string' && p.length >= 8;
const hash = (p) => bcrypt.hash(p, 12);

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email and password are required');
  const found = (await users.credentials(email));
  // same message for unknown user / wrong password (no user enumeration)
  if (!found || !(await bcrypt.compare(String(password), found.hash))) throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  if (!found.user.isActive) throw new AppError('This account has been deactivated', 403, 'DEACTIVATED');
  (await users.touchLogin(found.user._id));
  req.user = (await users.byId(found.user._id));
  await logActivity(req, 'LOGIN', 'auth', req.user.email);
  res.json({ success: true, token: sign(req.user), user: req.user });
});

// POST /api/auth/change-password  { currentPassword, newPassword }  (any logged-in user, for their own account)
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (typeof newPassword !== 'string' || newPassword.length < 10) throw new AppError('New password must be at least 10 characters');
  if (newPassword === currentPassword) throw new AppError('New password must be different from the current one');
  const found = await users.credentials(req.user.email);
  if (!found || !(await bcrypt.compare(String(currentPassword || ''), found.hash))) throw new AppError('Current password is incorrect', 400, 'WRONG_PASSWORD');
  await users.setPassword(req.user._id, await hash(newPassword));
  await logActivity(req, 'USER_PASSWORD_CHANGE', 'user', req.user.email);
  res.json({ success: true, message: 'Password changed' });
});

exports.me = (req, res) => res.json({ success: true, user: req.user });

exports.forgotPassword = asyncHandler(async (req, res) => {
  const user = (await users.byEmail(req.body.email || ''));
  if (user && user.isActive) {
    const token = crypto.randomBytes(32).toString('hex');
    (await users.setResetToken(user._id, crypto.createHash('sha256').update(token).digest('hex'), new Date(Date.now() + 30 * 60 * 1000).toISOString()));
    // No mail provider is wired in. The link is printed to the server log; the owner can also reset any password from Admin Users.
    console.log(`[auth] Password reset link for ${user.email}: ${env.adminUrl}/reset-password?token=${token}`);
  }
  res.json({ success: true, message: 'If that account exists, a reset link has been generated.' });
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!strongEnough(password)) throw new AppError('Password must be at least 8 characters');
  const user = (await users.byResetToken(crypto.createHash('sha256').update(String(token || '')).digest('hex')));
  if (!user) throw new AppError('Reset link is invalid or has expired', 400, 'INVALID_TOKEN');
  (await users.setPassword(user._id, await hash(password)));
  res.json({ success: true, message: 'Password updated. You can log in now.' });
});

// ---- owner-only user management ----
exports.listUsers = asyncHandler(async (_req, res) => res.json({ success: true, data: (await users.list()) }));

exports.createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name?.trim() || !email?.trim()) throw new AppError('Name and email are required');
  if (!strongEnough(password)) throw new AppError('Temporary password must be at least 8 characters');
  if (!['admin', 'manager', 'viewer'].includes(role)) throw new AppError('Role must be admin, manager or viewer (there is only one owner)');
  const user = (await users.create({ name: name.trim(), email, role, passwordHash: await hash(password) }));
  await logActivity(req, 'USER_INVITE', 'user', user.email, { role });
  res.status(201).json({ success: true, data: user });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const user = (await users.byId(req.params.id));
  if (!user) throw new AppError('User not found', 404);
  const isSelf = user._id === req.user._id;
  if (user.role === 'owner' && !isSelf) throw new AppError('The owner account cannot be modified by others', 403);
  if (isSelf && (req.body.isActive === false || (req.body.role && req.body.role !== 'owner'))) throw new AppError('You cannot deactivate or demote yourself', 400);
  const patch = {};
  if (req.body.role !== undefined && !isSelf) { if (!['admin', 'manager', 'viewer'].includes(req.body.role)) throw new AppError('Invalid role'); patch.role = req.body.role; }
  if (req.body.isActive !== undefined) patch.isActive = Boolean(req.body.isActive);
  if (req.body.name) patch.name = String(req.body.name).trim();
  if (req.body.password) { if (!strongEnough(req.body.password)) throw new AppError('Password must be at least 8 characters'); patch.passwordHash = await hash(req.body.password); }
  const saved = (await users.update(user._id, patch));
  await logActivity(req, 'USER_UPDATE', 'user', saved.email, { role: saved.role, isActive: saved.isActive });
  res.json({ success: true, data: saved });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  const user = (await users.byId(req.params.id));
  if (!user) throw new AppError('User not found', 404);
  if (user.role === 'owner') throw new AppError('The owner account cannot be deleted', 403);
  (await users.remove(user._id));
  await logActivity(req, 'USER_REVOKE', 'user', user.email);
  res.json({ success: true, message: 'Access revoked' });
});
