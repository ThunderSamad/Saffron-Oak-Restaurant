const router = require('express').Router();
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const { User, Table, Reservation, MenuItem, ContactMessage } = require('../models');
const { auth, admin, optionalAuth } = require('../middleware/auth');
const wrap = fn => (req, res, next) => fn(req, res, next).catch(next);
const bad = (res, m, c = 400) => res.status(c).json({ error: m });

// Rules: 90 min dining + 15 min buffer => each booking blocks 4 half-hour slots (120 min).
const OPEN = 12 * 60, LAST_START = 21 * 60, BLOCK_SLOTS = 4;
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const slotKeys = (table, date, time) => Array.from({ length: BLOCK_SLOTS }, (_, i) => `${table}|${date}|${toMin(time) + i * 30}`);
function checkInput(date, time, guests) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !/^\d{2}:\d{2}$/.test(time || '')) return 'Valid date and time required';
  const m = toMin(time);
  if (m % 30 || m < OPEN || m > LAST_START) return 'Time must be on the half hour between 12:00 and 21:00';
  if (!(Number(guests) >= 1 && Number(guests) <= 20)) return 'Guests must be between 1 and 20';
  if (new Date(`${date}T${time}:00`) <= new Date()) return 'Date/time must be in the future';
}
async function freeTables(date, time, guests) {
  const tables = await Table.find({ active: true, capacity: { $gte: guests } }).sort({ capacity: 1, number: 1 });
  const all = tables.flatMap(t => slotKeys(t._id, date, time));
  const taken = new Set((await Reservation.find({ status: { $in: ['pending', 'confirmed'] }, slots: { $in: all } })).flatMap(r => r.slots));
  return tables.filter(t => !slotKeys(t._id, date, time).some(k => taken.has(k)));
}

// ---- Auth
router.post('/auth/register', wrap(async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 6) return bad(res, 'Name, valid email and password (6+ chars) required');
  if (await User.findOne({ email: email.toLowerCase() })) return bad(res, 'Email already registered', 409);
  await User.create({ name, email, phone, password: await bcrypt.hash(password, 10) });
  res.status(201).json({ message: 'Registered' });
}));
router.post('/auth/login', wrap(async (req, res) => {
  const u = await User.findOne({ email: (req.body.email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password))) return bad(res, 'Invalid email or password', 401);
  const user = { id: u._id, name: u.name, email: u.email, role: u.role };
  res.json({ token: jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '1d' }), user });
}));

// ---- Menu
router.get('/menu', wrap(async (req, res) => res.json(await MenuItem.find().sort({ category: 1, name: 1 }))));
router.post('/menu', auth, admin, wrap(async (req, res) => res.status(201).json(await MenuItem.create(req.body))));
router.put('/menu/:id', auth, admin, wrap(async (req, res) => res.json(await MenuItem.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }))));
router.delete('/menu/:id', auth, admin, wrap(async (req, res) => { await MenuItem.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' }); }));

// ---- Tables
router.get('/tables/availability', wrap(async (req, res) => {
  const { date, time, guests } = req.query, err = checkInput(date, time, guests);
  if (err) return bad(res, err);
  const partySize = Number(guests);
  const allTables = await Table.find({ active: true }).sort({ capacity: 1, number: 1 });
  const suitable = allTables.filter(t => t.capacity >= partySize);
  const keys = suitable.flatMap(t => slotKeys(t._id, date, time));
  const taken = new Set((await Reservation.find({
    status: { $in: ['pending', 'confirmed'] }, slots: { $in: keys }
  })).flatMap(r => r.slots));
  const tableStatus = allTables.map(t => {
    const fits = t.capacity >= partySize;
    const isFree = fits && !slotKeys(t._id, date, time).some(k => taken.has(k));
    return {
      number: t.number,
      capacity: t.capacity,
      suitable: fits,
      available: isFree,
      status: !fits ? 'not-suitable' : (isFree ? 'available' : 'booked')
    };
  });
  const availableCount = tableStatus.filter(t => t.available).length;
  res.set('Cache-Control', 'no-store');
  res.json({ available: availableCount > 0, count: availableCount, tables: tableStatus });
}));
router.get('/tables', auth, admin, wrap(async (req, res) => res.json(await Table.find().sort({ number: 1 }))));
router.post('/tables', auth, admin, wrap(async (req, res) => res.status(201).json(await Table.create(req.body))));
router.put('/tables/:id', auth, admin, wrap(async (req, res) => res.json(await Table.findByIdAndUpdate(req.params.id, req.body, { new: true }))));
router.delete('/tables/:id', auth, admin, wrap(async (req, res) => {
  if (await Reservation.exists({ table: req.params.id, status: { $in: ['pending', 'confirmed'] } })) return bad(res, 'Table has active reservations', 409);
  await Table.findByIdAndDelete(req.params.id); res.json({ message: 'Deleted' });
}));

// ---- Reservations (customer)
router.post('/reservations', optionalAuth, wrap(async (req, res) => {
  const { name, email, phone, date, time, notes } = req.body, guests = Number(req.body.guests);
  const err = checkInput(date, time, guests);
  if (err) return bad(res, err);
  if (!name || !phone) return bad(res, 'Name and phone required');
  for (const t of await freeTables(date, time, guests)) {
    try { // unique index makes this atomic: a simultaneous request for the same slot fails with E11000
      const r = await Reservation.create({ user: req.user?.id, table: t._id, name, email, phone, date, time, guests, notes, slots: slotKeys(t._id, date, time) });
      return res.status(201).json(await r.populate('table'));
    } catch (e) { if (e.code !== 11000) throw e; }
  }
  bad(res, 'No table available for that date, time and party size', 409);
}));
router.get('/reservations/mine', auth, wrap(async (req, res) => res.json(await Reservation.find({ user: req.user.id }).populate('table').sort({ date: -1, time: -1 }))));
router.post('/reservations/lookup', wrap(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').replace(/\D/g, '');
  if (!/^\S+@\S+\.\S+$/.test(email) || phone.length < 7) return bad(res, 'Enter the email and phone number used for the booking');
  const rows = await Reservation.find({ email, phone }).select('name email phone date time guests status createdAt').populate('table', 'number').sort({ date: -1, time: -1 });
  res.json(rows);
}));

// Guest customer cancellation with email + phone verification
router.post('/reservations/lookup/cancel', wrap(async (req, res) => {
  const reservationId = String(req.body.reservationId || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').replace(/\D/g, '');

  if (!/^[a-f\d]{24}$/i.test(reservationId)) {
    return bad(res, 'Invalid booking reference', 400);
  }

  if (!email || phone.length < 7) {
    return bad(res, 'Enter your booking email and phone number', 400);
  }

  const r = await Reservation.findById(reservationId);

  if (!r ||
      String(r.email || '').trim().toLowerCase() !== email ||
      String(r.phone || '').replace(/\D/g, '') !== phone) {
    return bad(res, 'Booking not found or contact details do not match', 404);
  }

  if (!['pending', 'confirmed'].includes(r.status)) {
    return bad(res, 'This booking can no longer be cancelled', 409);
  }

  r.status = 'cancelled';
  await r.save();

  res.json({ message: 'Reservation cancelled successfully', status: r.status });
}));
router.patch('/reservations/:id/cancel', auth, wrap(async (req, res) => {
  const r = await Reservation.findOne({ _id: req.params.id, user: req.user.id }); // owner-only
  if (!r) return bad(res, 'Reservation not found', 404);
  if (!['pending', 'confirmed'].includes(r.status)) return bad(res, 'Cannot cancel this reservation');
  r.status = 'cancelled'; await r.save(); res.json(r);
}));

// ---- Admin
router.get('/admin/reservations', auth, admin, wrap(async (req, res) => res.json(await Reservation.find().populate('table').sort({ date: -1, time: -1 }))));
router.patch('/admin/reservations/:id', auth, admin, wrap(async (req, res) => {
  const status = req.body.status;
  if (!['confirmed', 'rejected'].includes(status)) return bad(res, 'Status must be confirmed or rejected');
  const r = await Reservation.findById(req.params.id);
  if (!r) return bad(res, 'Not found', 404);
  if (['cancelled', 'rejected'].includes(r.status)) return bad(res, 'Reservation already closed', 409);
  r.status = status; await r.save(); res.json(r);
}));
router.get('/admin/stats', auth, admin, wrap(async (req, res) => {
  const c = s => Reservation.countDocuments(s ? { status: s } : {});
  const [total, pending, confirmed, cancelled, rejected] = await Promise.all([c(), c('pending'), c('confirmed'), c('cancelled'), c('rejected')]);
  res.json({ total, pending, confirmed, cancelled, rejected });
}));
router.get('/admin/customers', auth, admin, wrap(async (req, res) => res.json(await User.find({ role: 'customer' }).select('-password').sort({ createdAt: -1 }))));
router.get('/admin/messages', auth, admin, wrap(async (req, res) => res.json(await ContactMessage.find().sort({ createdAt: -1 }))));

// ---- Contact
router.post('/contact', wrap(async (req, res) => {
  const { name, email, message } = req.body;
  if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || !message) return bad(res, 'Name, valid email and message required');
  await ContactMessage.create({ name, email, message }); res.status(201).json({ message: 'Message sent' });
}));
module.exports = router;
