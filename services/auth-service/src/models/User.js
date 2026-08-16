import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    watchlist: [{ type: String, uppercase: true }],
    priceAlerts: [
      {
        stock: { type: String, uppercase: true, required: true },
        condition: { type: String, enum: ['ABOVE', 'BELOW'], required: true },
        targetPrice: { type: Number, required: true },
        triggered: { type: Boolean, default: false },
      },
    ],
  },
  { timestamps: true }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    watchlist: this.watchlist,
    priceAlerts: this.priceAlerts,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
