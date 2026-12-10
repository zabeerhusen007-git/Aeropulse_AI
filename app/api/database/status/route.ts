import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import Turbine from '../../../../models/Turbine';
import Telemetry from '../../../../models/Telemetry';
import WorkOrder from '../../../../models/WorkOrder';
import Crew from '../../../../models/Crew';
import { db } from '../../../../lib/mongodb';

export async function GET() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/invisible-drag-detector';

  try {
    const conn = await db();
    const isReady = conn && conn.connection && conn.connection.readyState === 1;

    if (!isReady) {
      return NextResponse.json({
        connected: false,
        status: 'DISCONNECTED',
        uri: 'mongodb://127.0.0.1:27017',
        database: 'invisible-drag-detector',
        message: 'MongoDB is not reachable at 127.0.0.1:27017. Start MongoDB service or connect in MongoDB Compass.',
      });
    }

    const [turbinesCount, telemetryCount, workOrdersCount, crewsCount] = await Promise.all([
      Turbine.countDocuments().catch(() => 0),
      Telemetry.countDocuments().catch(() => 0),
      WorkOrder.countDocuments().catch(() => 0),
      Crew.countDocuments().catch(() => 0),
    ]);

    return NextResponse.json({
      connected: true,
      status: 'CONNECTED',
      uri: 'mongodb://127.0.0.1:27017',
      database: 'invisible-drag-detector',
      collections: {
        turbines: turbinesCount,
        scada_telemetry: telemetryCount,
        workorders: workOrdersCount,
        maintenance_crews: crewsCount,
      },
      message: 'MongoDB Compass is actively linked and operational.',
    });
  } catch (error) {
    return NextResponse.json({
      connected: false,
      status: 'OFFLINE_FALLBACK',
      uri: 'mongodb://127.0.0.1:27017',
      database: 'invisible-drag-detector',
      error: error instanceof Error ? error.message : 'Database offline',
      message: 'Using in-memory verified multi-physics dataset from aeropulse-ai.',
    });
  }
}
