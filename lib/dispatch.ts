import mongoose from 'mongoose';
import Crew from '../models/Crew';
import Turbine from '../models/Turbine';
import WorkOrder from '../models/WorkOrder';
import type { Turbine as TurbineData } from '../types';
import { assessMaintenance } from './maintenance-advisor';

const crewRoster = [
  { crewId: 'CREW-01', name: 'Alex Rivera', role: 'Lead turbine technician' },
  { crewId: 'CREW-02', name: 'Jordan Lee', role: 'Wind turbine technician' },
  { crewId: 'CREW-03', name: 'Sam Taylor', role: 'Electrical technician' },
  { crewId: 'CREW-04', name: 'Casey Morgan', role: 'Mechanical technician' },
  { crewId: 'CREW-05', name: 'Riley Brooks', role: 'Blade inspection technician' },
  { crewId: 'CREW-06', name: 'Jamie Chen', role: 'Yaw system technician' },
  { crewId: 'CREW-07', name: 'Morgan Patel', role: 'Electrical technician' },
  { crewId: 'CREW-08', name: 'Taylor Kim', role: 'Mechanical technician' },
];
const activeStatuses = ['QUEUED', 'DISPATCHED', 'EN_ROUTE', 'ON_SITE', 'IN_PROGRESS', 'BLOCKED'];

export async function ensureCrewRoster() {
  for (const crew of crewRoster) {
    await Crew.updateOne({ crewId: crew.crewId }, { $setOnInsert: { ...crew, availability: 'AVAILABLE' } }, { upsert: true });
  }
}

function ticketId() {
  return `WO-${new Date().getFullYear()}-${new mongoose.Types.ObjectId().toHexString().slice(-8).toUpperCase()}`;
}

async function claimCrew() {
  return Crew.findOneAndUpdate(
    { availability: 'AVAILABLE', activeTicketId: { $in: [null, ''] } },
    { $set: { availability: 'DISPATCHED', updatedAt: new Date() } },
    { new: true, sort: { updatedAt: 1, crewId: 1 } },
  );
}

export async function createWorkOrder(input: Record<string, any>, dispatchSource: 'MANUAL' | 'AUTO_STRESS_THRESHOLD' = 'MANUAL') {
  await ensureCrewRoster();
  const crew = await claimCrew();
  const id = ticketId();
  try {
    const order = await WorkOrder.create({
      ...input,
      ticketId: id,
      status: crew ? 'DISPATCHED' : 'QUEUED',
      dispatchSource,
      crewId: crew?.crewId,
      technicianAssigned: crew?.name || 'Awaiting available crew',
      progressUpdatedAt: new Date(),
    });
    if (crew) await Crew.updateOne({ crewId: crew.crewId }, { $set: { activeTicketId: id, updatedAt: new Date() } });
    return order;
  } catch (error) {
    if (crew) await Crew.updateOne({ crewId: crew.crewId }, { $set: { availability: 'AVAILABLE', activeTicketId: null, updatedAt: new Date() } });
    throw error;
  }
}

export async function autoDispatchIfCritical(turbine: TurbineData) {
  if (turbine.currentMetrics.mechanicalStressScore <= 90) return null;
  const existing = await WorkOrder.exists({ turbineId: turbine.turbineId, status: { $in: activeStatuses } });
  if (existing) return null;
  const claimed = await Turbine.findOneAndUpdate(
    { turbineId: turbine.turbineId, stressDispatchArmed: { $ne: false }, 'currentMetrics.mechanicalStressScore': { $gt: 90 } },
    { $set: { stressDispatchArmed: false, updatedAt: new Date() } },
    { new: true },
  ).lean();
  if (!claimed) return null;
  const assessment = assessMaintenance(turbine);
  try {
    return await createWorkOrder({
      turbineId: turbine.turbineId,
      priority: 'CRITICAL',
      financialLossPerDayUSD: assessment.moneyAtRiskUSDPerDay,
      detectedYawOffsetDegrees: turbine.currentMetrics.relativeYawOffset,
      mechanicalStressScore: turbine.currentMetrics.mechanicalStressScore,
      maintenanceAssessment: assessment,
      gpsCoordinates: turbine.location,
      diagnosticSummary: `Automatic dispatch: mechanical stress reached ${Math.round(turbine.currentMetrics.mechanicalStressScore)}/100, above the 90-point threshold.`,
      recommendedAction: assessment.checks.join(' '),
    }, 'AUTO_STRESS_THRESHOLD');
  } catch (error) {
    await Turbine.updateOne({ turbineId: turbine.turbineId }, { $set: { stressDispatchArmed: true } });
    throw error;
  }
}

export async function assignNextQueuedWorkOrder() {
  await ensureCrewRoster();
  const queued = await WorkOrder.findOne({ status: 'QUEUED' }).sort({ createdAt: 1 });
  if (!queued) return null;
  const crew = await claimCrew();
  if (!crew) return null;
  const assigned = await WorkOrder.findOneAndUpdate(
    { _id: queued._id, status: 'QUEUED' },
    { $set: { status: 'DISPATCHED', crewId: crew.crewId, technicianAssigned: crew.name, progressUpdatedAt: new Date() } },
    { new: true },
  );
  if (!assigned) {
    await Crew.updateOne({ crewId: crew.crewId }, { $set: { availability: 'AVAILABLE', activeTicketId: null, updatedAt: new Date() } });
    return null;
  }
  await Crew.updateOne({ crewId: crew.crewId }, { $set: { activeTicketId: assigned.ticketId, updatedAt: new Date() } });
  return assigned;
}

export async function updateWorkOrderProgress(ticket: string, status: string) {
  if (!['DISPATCHED', 'EN_ROUTE', 'ON_SITE', 'IN_PROGRESS', 'BLOCKED', 'COMPLETED', 'CANCELLED'].includes(status)) {
    throw new Error('Unsupported work-order status');
  }
  const order = await WorkOrder.findOne({ ticketId: ticket });
  if (!order) return null;
  order.status = status;
  order.progressUpdatedAt = new Date();
  if (status === 'COMPLETED' || status === 'CANCELLED') order.completedAt = new Date();
  await order.save();
  if (order.crewId) {
    if (status === 'COMPLETED' || status === 'CANCELLED') {
      await Crew.updateOne({ crewId: order.crewId }, { $set: { availability: 'AVAILABLE', activeTicketId: null, updatedAt: new Date() } });
      await assignNextQueuedWorkOrder();
    } else {
      await Crew.updateOne({ crewId: order.crewId }, { $set: { availability: status === 'ON_SITE' || status === 'IN_PROGRESS' || status === 'BLOCKED' ? 'ON_SITE' : 'DISPATCHED', updatedAt: new Date() } });
    }
  }
  return order;
}

export async function updateCrewAvailability(crewId: string, availability: 'AVAILABLE' | 'OFF_DUTY') {
  const crew = await Crew.findOne({ crewId });
  if (!crew) return null;
  if (crew.activeTicketId) throw new Error('Crew member has an active work order and cannot be set off duty');
  crew.availability = availability;
  crew.updatedAt = new Date();
  await crew.save();
  if (availability === 'AVAILABLE') await assignNextQueuedWorkOrder();
  return crew;
}

export async function assignQueuedWork() {
  return assignNextQueuedWorkOrder();
}

export const openWorkOrderStatuses = activeStatuses;
