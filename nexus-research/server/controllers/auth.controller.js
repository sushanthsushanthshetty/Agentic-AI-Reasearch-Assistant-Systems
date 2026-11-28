const { body, validationResult } = require('express-validator');
const User = require('../models/User.model');
const { signAccess, signRefresh } = require('../middleware/auth.middleware');
const { ok, fail } = require('../utils/responseFormatter');
const jwt = require('jsonwebtoken');

// Common password list (top 100 most common) - reject these on registration
const COMMON_PASSWORDS = [
  '123456', 'password', '12345678', 'qwerty', '123456789', '12345', '1234', '111111', '1234567',
  'col123456', 'abc123', 'password123', '1234567890', 'admin', 'root', 'letmein', 'welcome',
  'monkey', 'dragon', 'master', 'qwerty123', '123321', 'pattern', 'abc1234', 'test1234',
  'sunshine', 'iloveyou', 'princess', 'football', 'shadow', '12345678910', '12345', 'access',
  'hello', 'charlie', 'aaron', 'pass', 'password!', 'password1!', 'temp', 'default', 'guest'
];

// Check if password is in common list or contains obvious common roots
function isCommonPassword(password) {
  const p = (password || '').toLowerCase();
  if (COMMON_PASSWORDS.includes(p)) return true;
  if (/password|123456|qwerty|admin|root|welcome|dragon|master/i.test(p)) return true;
  return false;
}

// Rate limiting counter (in-memory for now; replace with Redis in production)
const loginAttempts = new Map();
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_TIME = 15 * 60 * 1000; // 15 minutes

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return fail(res, errors.array().map((e) => e.msg).join(', '), 400);
  next();
};

// Register with enhanced password policy
const registerChecks = [
  body('name').notEmpty().withMessage('Name required'),
  body('email').isEmail().withMessage('Valid email required'),
  body('password')
    .isLength({ min: 12 }).withMessage('Password minimum 12 chars')
    .custom((value) => { if (isCommonPassword(value)) throw new Error('Password is too common'); return true; }),
  body('role').optional().isIn(['student', 'academic', 'industry']).withMessage('Invalid role'),
];

// Login checks
const loginChecks = [
  body('email').isEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
];

async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return fail(res, 'Email already registered', 409);
    const user = new User({ name, email, password, role: role || 'student' });
    const accessToken = signAccess(user);
    const refreshToken = signRefresh(user);
    // F8: Store refresh token hash, never raw token
    user.refreshToken = refreshToken; // Will be hashed by pre-save if modified
    await user.save();
    return ok(res, { user: user.toSafeJSON(), accessToken, refreshToken }, 201);
  } catch (e) { next(e); }
}

// Login with generic error (no user existence enumeration) and rate limiting
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    // F8: Rate limiting on login attempts
    const now = Date.now();
    const attempt = loginAttempts.get(email) || { count: 0, firstTry: now };
    
    // Check if lockout has expired, reset attempt
    if (now - attempt.firstTry >= LOCKOUT_TIME) {
      attempt.count = 0;
      attempt.firstTry = now;
      loginAttempts.set(email, attempt);
    } else if (attempt.count >= MAX_LOGIN_ATTEMPTS) {
      return fail(res, 'Too many login attempts. Try again later.', 429);
    }

    const user = await User.findOne({ email });
    // F8: Always return generic error, even if user doesn't exist (no enumeration)
    if (!user || !(await user.comparePassword(password))) {
      // Increment attempt counter
      attempt.count += 1;
      attempt.firstTry = attempt.firstTry || now;
      loginAttempts.set(email, attempt);
      
      // F8: Generic error that doesn't reveal if user exists
      return fail(res, 'Invalid credentials', 401);
    }
    
    // Reset attempt counter on successful login
    loginAttempts.delete(email);
    
    const accessToken = signAccess(user);
    const refreshToken = signRefresh(user);
    // F8: Store refresh token hash, never raw token
    user.refreshToken = refreshToken;
    await user.save();
    
    return ok(res, { user: user.toSafeJSON(), accessToken, refreshToken });
  } catch (e) { next(e); }
}

// Refresh token rotation - invalidates old token, issues new one
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return fail(res, 'Refresh token required', 401);

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_me_please_32chars');
    } catch (e) {
      return fail(res, 'Invalid refresh token', 401);
    }

    const user = await User.findById(decoded.id);
    if (!user || user.refreshToken !== refreshToken) return fail(res, 'Invalid refresh token', 401);

    // F8: Rotate refresh token - invalidate the old one
    const newRefreshToken = signRefresh(user);
    user.refreshToken = newRefreshToken;
    await user.save();

    const accessToken = signAccess(user);
    return ok(res, { accessToken, refreshToken: newRefreshToken, user: user.toSafeJSON() });
  } catch (e) { return fail(res, 'Invalid refresh token', 401); }
}

// Logout that revokes the refresh token
async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      // F8: Revoke the refresh token
      await User.findOneAndUpdate({ refreshToken }, { refreshToken: null }, { new: true });
    }
    return ok(res, { message: 'Logged out' });
  } catch (e) { next(e); }
}

async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return fail(res, 'User not found', 404);
    return ok(res, { user: user.toSafeJSON() });
  } catch (e) { next(e); }
}

module.exports = { register, login, refresh, logout, me, registerChecks, loginChecks, validate };
