const mongoose = require('mongoose');
const { Schema, model } = mongoose;
const User = model('User', new Schema({
  name: { type: String, required: true, trim: true }, email: { type: String, required: true, unique: true, lowercase: true },
  phone: String, password: { type: String, required: true }, role: { type: String, enum: ['customer', 'admin'], default: 'customer' }
}, { timestamps: true }));
const Table = model('Table', new Schema({
  number: { type: Number, required: true, unique: true }, capacity: { type: Number, required: true, min: 1 }, active: { type: Boolean, default: true }
}));
const rSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: false }, table: { type: Schema.Types.ObjectId, ref: 'Table', required: true },
  name: String, email: String, phone: String, date: { type: String, required: true }, time: { type: String, required: true },
  guests: { type: Number, required: true }, notes: String,
  status: { type: String, enum: ['pending', 'confirmed', 'rejected', 'cancelled'], default: 'pending' },
  slots: [String]
}, { timestamps: true });
// Atomic double-booking guard: no two ACTIVE reservations may share a "table|date|slot" key.
rSchema.index({ slots: 1 }, { unique: true, partialFilterExpression: { status: { $in: ['pending', 'confirmed'] } } });
const Reservation = model('Reservation', rSchema);
const MenuItem = model('MenuItem', new Schema({
  name: { type: String, required: true }, category: { type: String, required: true }, description: String, price: { type: Number, required: true }, image: String
}));
const ContactMessage = model('ContactMessage', new Schema({ name: String, email: String, message: String }, { timestamps: true }));
module.exports = { User, Table, Reservation, MenuItem, ContactMessage };
