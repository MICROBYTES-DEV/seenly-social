import mongoose from 'mongoose';
import { Admin } from './server/src/db.js';
import 'dotenv/config';

mongoose.connect(process.env.MONGO_URI || 'mongodb+srv://dencewance:90Dencewance@cluster0.zox24.mongodb.net/dencewance?retryWrites=true&w=majority&appName=Cluster0')
  .then(async () => {
    const user = await Admin.findOne({ email: 'vipno1official@gmail.com' });
    console.log('vipno1official@gmail.com role:', user ? user.role : 'not found');
    const allDevs = await Admin.find({ role: 'developer' });
    console.log('Devs:', allDevs.map(d => ({ email: d.email, role: d.role })));
    process.exit(0);
  });
