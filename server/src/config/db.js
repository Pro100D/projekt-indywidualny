import dns from 'node:dns';
import mongoose from 'mongoose';

const PUBLIC_DNS = ['1.1.1.1', '8.8.8.8'];

export async function connectDB(uri) {
  try {
    await mongoose.connect(uri);
  } catch (err) {
    if (err.syscall !== 'querySrv') throw err;
    console.warn(`DNS tej sieci nie zwrócił adresu bazy (${err.code}) — ponawiam przez publiczny DNS ${PUBLIC_DNS.join(', ')}`);
    dns.setServers(PUBLIC_DNS);
    await mongoose.connect(uri);
  }
  console.log('Połączono z MongoDB');
}
