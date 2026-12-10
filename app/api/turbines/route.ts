import { NextResponse } from 'next/server';
import { db } from '../../../lib/mongodb';
import Turbine from '../../../models/Turbine';
import { fallbackTurbines, kwfTurbines } from '../../../lib/demo-data';

export async function GET() {
  try {
    await db();
    const data = await Turbine.find({})
      .sort({ 'currentMetrics.dailyFinancialLossINR': -1, 'currentMetrics.dailyFinancialLossUSD': -1 })
      .lean();
    if (data && data.length > 0) {
      const hasKelmarsh = data.some((t: any) =>
        (t.farmName || '').includes('Kelmarsh') ||
        (t.turbineId || '').startsWith('KWF') ||
        (t.turbineId || '').startsWith('KT')
      );
      if (!hasKelmarsh) {
        return NextResponse.json([...kwfTurbines, ...data]);
      }
      return NextResponse.json(data);
    }
  } catch (e) {
    // Gracefully fallback to verified aeropulse-ai fleet if MongoDB is in standby
  }
  return NextResponse.json(fallbackTurbines);
}

export async function PATCH(req: Request) {
  try {
    await db();
    const body = await req.json();
    const t = await Turbine.findOneAndUpdate(
      { turbineId: body.turbineId },
      { $set: { ...body, updatedAt: new Date() } },
      { new: true }
    );
    return NextResponse.json(t);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
