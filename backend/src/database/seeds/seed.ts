/**
 * Fills the database with demo data:  npm run seed
 *
 * - 4 users: admin, ops, 2 shipper companies (password = SEED_PASSWORD from .env)
 * - 12 shipments in different states, made through ShipmentsService,
 *   so the demo data follows the same rules as the real API.
 *
 * Safe to run again: users are upserted by email, shipments are only added
 * if the shipments collection is empty.
 */
import { setServers } from 'node:dns';
import { NestFactory } from '@nestjs/core';
import { getModelToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcryptjs';
import { Model } from 'mongoose';
import { AppModule } from '../../app.module';
import { Role } from '../../common/enums/role.enum';
import { AuthUser } from '../../common/interfaces/auth-user.interface';
import { Counter } from '../../modules/shipments/schemas/counter.schema';
import { Shipment } from '../../modules/shipments/schemas/shipment.schema';
import { ShipmentStatus } from '../../modules/shipments/shipment-status';
import { ShipmentsService } from '../../modules/shipments/shipments.service';
import { User } from '../../modules/users/schemas/user.schema';

const USERS = [
  { name: 'Aarav Shah', email: 'admin@freightpilot.dev', role: Role.Admin },
  { name: 'Neha Desai', email: 'ops@freightpilot.dev', role: Role.Ops },
  { name: 'Rakesh Patel', email: 'patel.textiles@freightpilot.dev', role: Role.Shipper, companyName: 'Patel Textiles, Surat' },
  { name: 'Meena Joshi', email: 'ganesh.chem@freightpilot.dev', role: Role.Shipper, companyName: 'Shree Ganesh Chemicals, Ankleshwar' },
];

const ROUTES = [
  { o: ['Surat', 'Gujarat'], d: ['Mumbai', 'Maharashtra'], material: 'Cotton fabric rolls', kg: 8000, amt: 18000 },
  { o: ['Ahmedabad', 'Gujarat'], d: ['Jaipur', 'Rajasthan'], material: 'Readymade garments', kg: 5000, amt: 26000 },
  { o: ['Ankleshwar', 'Gujarat'], d: ['Pune', 'Maharashtra'], material: 'Industrial chemicals (drums)', kg: 12000, amt: 32000 },
  { o: ['Vadodara', 'Gujarat'], d: ['Indore', 'Madhya Pradesh'], material: 'PVC pipes', kg: 9000, amt: 24000 },
  { o: ['Rajkot', 'Gujarat'], d: ['Delhi', 'Delhi'], material: 'Engine parts', kg: 7000, amt: 52000 },
  { o: ['Surat', 'Gujarat'], d: ['Bengaluru', 'Karnataka'], material: 'Synthetic yarn', kg: 10000, amt: 61000 },
];

const TRUCKS = [
  { vehicleNumber: 'GJ05AB1234', driverName: 'Ramesh Yadav', driverPhone: '9825012345' },
  { vehicleNumber: 'GJ01CD5678', driverName: 'Suresh Chauhan', driverPhone: '9898054321' },
  { vehicleNumber: 'GJ16EF9012', driverName: 'Mahesh Thakor', driverPhone: '9712098765' },
  { vehicleNumber: 'MH04GH3456', driverName: 'Iqbal Shaikh', driverPhone: '9930011223' },
];

// How far each demo shipment has moved along the life cycle
const JOURNEYS: ShipmentStatus[][] = [
  [],
  [ShipmentStatus.Dispatched],
  [ShipmentStatus.Dispatched, ShipmentStatus.InTransit],
  [ShipmentStatus.Dispatched, ShipmentStatus.InTransit, ShipmentStatus.Delivered],
  [ShipmentStatus.Cancelled],
  [ShipmentStatus.Dispatched, ShipmentStatus.InTransit],
];

const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

async function seed() {
  const password = process.env.SEED_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error('Set SEED_PASSWORD (8+ characters) in .env before seeding');
  }
  if (process.env.DNS_SERVERS) setServers(process.env.DNS_SERVERS.split(','));

  // An "application context" = the Nest app without the HTTP server
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  try {
    const userModel = app.get<Model<User>>(getModelToken(User.name));
    const shipmentModel = app.get<Model<Shipment>>(getModelToken(Shipment.name));
    const shipments = app.get(ShipmentsService);

    // 1. Users (upsert = update if exists, insert if not)
    const passwordHash = await bcrypt.hash(password, 10);
    const saved: Record<string, string> = {};
    for (const u of USERS) {
      const doc = await userModel.findOneAndUpdate(
        { email: u.email },
        { $set: { ...u, passwordHash, isActive: true } },
        { upsert: true, returnDocument: 'after' },
      );
      saved[u.email] = doc.id as string;
      console.log(`👤 ${u.role.padEnd(7)} ${u.email}`);
    }

    // 2. Shipments
    // npm run seed -- --fresh  → delete all shipments + numbering and start again (never in production)
    if (process.argv.includes('--fresh')) {
      if (process.env.NODE_ENV === 'production') throw new Error('--fresh is not allowed in production');
      const counterModel = app.get<Model<Counter>>(getModelToken(Counter.name));
      const { deletedCount } = await shipmentModel.deleteMany({});
      await counterModel.deleteMany({ _id: /^shipment-/ });
      console.log(`🧹 Deleted ${deletedCount} old shipments`);
    }
    if ((await shipmentModel.countDocuments()) > 0) {
      console.log('📦 Shipments already exist – skipped (use: npm run seed -- --fresh)');
      return;
    }

    const ops: AuthUser = { id: saved['ops@freightpilot.dev'], email: 'ops@freightpilot.dev', role: Role.Ops };
    const shipperIds = [saved['patel.textiles@freightpilot.dev'], saved['ganesh.chem@freightpilot.dev']];

    for (let i = 0; i < 12; i++) {
      const r = ROUTES[i % ROUTES.length];
      const s = await shipments.create(
        {
          shipperId: shipperIds[i % 2],
          origin: { city: r.o[0], state: r.o[1] },
          destination: { city: r.d[0], state: r.d[1] },
          material: r.material,
          weightKg: r.kg,
          freightAmount: r.amt,
          advancePaid: Math.round(r.amt * 0.3),
          pickupDate: daysFromNow(-6 + i),
          expectedDeliveryDate: daysFromNow(-3 + i),
          ewayBillNumber: r.amt > 50000 ? `EWB${Date.now().toString().slice(-9)}${i}` : undefined,
        },
        ops,
      );

      const journey = JOURNEYS[i % JOURNEYS.length];
      if (journey[0] === ShipmentStatus.Dispatched) {
        await shipments.assignVehicle(s.id as string, TRUCKS[i % TRUCKS.length], ops);
      }
      for (const status of journey) {
        await shipments.updateStatus(s.id as string, { status }, ops);
      }
      console.log(`📦 ${s.shipmentNumber}  ${r.o[0]} → ${r.d[0]}  [${journey.at(-1) ?? 'booked'}]`);
    }
  } finally {
    await app.close(); // closes the DB connection so the script can exit
  }
}

seed()
  .then(() => console.log('✅ Seed done'))
  .catch((err: unknown) => {
    console.error('❌ Seed failed:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
