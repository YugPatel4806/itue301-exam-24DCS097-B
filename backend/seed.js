require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Doctor = require('./models/Doctor');
const User = require('./models/User');

const SEED_DOCTORS = [
  {
    name: 'Dr. Aarav Mehta',
    specialization: 'Cardiology',
    consultationFee: 800,
    isAvailable: true,
  },
  {
    name: 'Dr. Priya Sharma',
    specialization: 'Dermatology',
    consultationFee: 500,
    isAvailable: true,
  },
  {
    name: 'Dr. Vikram Patel',
    specialization: 'Orthopedics',
    consultationFee: 1200,
    isAvailable: false,
  },
  {
    name: 'Dr. Neha Desai',
    specialization: 'Pediatrics',
    consultationFee: 600,
    isAvailable: true,
  },
  {
    name: 'Dr. Kabir Joshi',
    specialization: 'Neurology',
    consultationFee: 1000,
    isAvailable: true,
  },
  {
    name: 'Dr. Ananya Nair',
    specialization: 'General Medicine',
    consultationFee: 400,
    isAvailable: true,
  },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    for (const doc of SEED_DOCTORS) {
      await Doctor.findOneAndUpdate(
        { name: doc.name },
        { $set: doc },
        { upsert: true, new: true, runValidators: true }
      );
    }
    console.log(`Upserted ${SEED_DOCTORS.length} clinic specialists (1 unavailable).`);

    const demoUsers = [
      {
        name: 'Riya Shah',
        email: 'patient@medislot.com',
        password: 'Password123',
        phone: '9876543210',
        role: 'patient',
      },
      {
        name: 'Dr. Aarav Mehta',
        email: 'doctor@medislot.com',
        password: 'Password123',
        phone: '9123456789',
        role: 'doctor',
      },
    ];

    for (const u of demoUsers) {
      const existing = await User.findOne({ email: u.email });
      if (!existing) {
        await User.create(u);
        console.log(`Created ${u.role} account: ${u.email}`);
      } else {
        console.log(`Account already exists: ${u.email} (${existing.role})`);
      }
    }

    await mongoose.disconnect();
    console.log('Database seeding completed.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err.message);
    process.exit(1);
  }
};

seedDatabase();
