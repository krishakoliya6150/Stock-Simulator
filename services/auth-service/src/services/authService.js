import jwt from 'jsonwebtoken';
import { AppError } from '@stock-sim/shared';
import { User } from '../models/User.js';
import { setSession, deleteSession } from '../config/redis.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const COOKIE_NAME = process.env.COOKIE_NAME || 'stock_sim_token';

export const signToken = (userId) => jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

export const verifyToken = (token) => jwt.verify(token, JWT_SECRET);

// export const registerUser = async ({ name, email, password }) => {
//   const existing = await User.findOne({ email });
//   if (existing) throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');

//   const user = await User.create({ name, email, password });
//   const token = signToken(user._id);
//   await setSession(user._id.toString(), token);

//   return { user: user.toPublicJSON(), token };
// };
export const registerUser = async ({ name, email, password }) => {
  try {
    console.log("Step 1: Checking existing user");
    const existing = await User.findOne({ email });

    if (existing) {
      throw new AppError('Email already registered', 409, 'EMAIL_EXISTS');
    }

    console.log("Step 2: Creating user");
    const user = await User.create({ name, email, password });

    console.log("Step 3: Signing token");
    const token = signToken(user._id);

    console.log("Step 4: Saving session to Redis");
    await setSession(user._id.toString(), token);

    console.log("Step 5: Success");
    return { user: user.toPublicJSON(), token };

  } catch (err) {
    console.error("REGISTER ERROR:", err);
    throw err;
  }
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
  }

  const token = signToken(user._id);
  await setSession(user._id.toString(), token);

  return { user: user.toPublicJSON(), token };
};

export const logoutUser = async (userId) => {
  await deleteSession(userId);
};

export const getUserProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  return user.toPublicJSON();
};

export const updateUserProfile = async (userId, updates) => {
  const allowed = ['name'];
  const filtered = {};
  for (const key of allowed) {
    if (updates[key] !== undefined) filtered[key] = updates[key];
  }

  const user = await User.findByIdAndUpdate(userId, filtered, { new: true, runValidators: true });
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  return user.toPublicJSON();
};

export const addToWatchlist = async (userId, symbol) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $addToSet: { watchlist: symbol.toUpperCase() } },
    { new: true }
  );
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  return user.watchlist;
};

export const removeFromWatchlist = async (userId, symbol) => {
  const user = await User.findByIdAndUpdate(
    userId,
    { $pull: { watchlist: symbol.toUpperCase() } },
    { new: true }
  );
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  return user.watchlist;
};

export const addPriceAlert = async (userId, { stock, condition, targetPrice }) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  user.priceAlerts.push({ stock: stock.toUpperCase(), condition, targetPrice, triggered: false });
  await user.save();
  return user.priceAlerts;
};

export const removePriceAlert = async (userId, alertId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');

  user.priceAlerts = user.priceAlerts.filter((a) => a._id.toString() !== alertId);
  await user.save();
  return user.priceAlerts;
};

export const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new AppError('User not found', 404, 'USER_NOT_FOUND');
  return user;
};

export { COOKIE_NAME };
