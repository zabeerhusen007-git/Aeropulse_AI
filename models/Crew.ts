import { Schema, models, model } from 'mongoose';

const S = new Schema({
  crewId: { type: String, unique: true, required: true },
  name: { type: String, required: true },
  role: { type: String, default: 'Wind turbine service technician' },
  availability: { type: String, enum: ['AVAILABLE', 'DISPATCHED', 'ON_SITE', 'OFF_DUTY'], default: 'AVAILABLE' },
  activeTicketId: String,
  updatedAt: { type: Date, default: Date.now },
}, { collection: 'maintenance_crews' });

export default models.Crew || model('Crew', S);
