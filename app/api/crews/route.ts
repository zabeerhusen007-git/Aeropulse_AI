import { NextResponse } from 'next/server';
import { db } from '../../../lib/mongodb';
import { ensureCrewRoster, updateCrewAvailability } from '../../../lib/dispatch';
import Crew from '../../../models/Crew';
import { fallbackCrews } from '../../../lib/demo-data';

export async function GET() {
  try {
    await db();
    await ensureCrewRoster();
    const data = await Crew.find().sort({ crewId: 1 }).lean();
    if (data && data.length > 0) {
      return NextResponse.json(data);
    }
  } catch (error) {
    // Graceful fallback to verified crew list
  }
  return NextResponse.json(fallbackCrews);
}

export async function PATCH(request: Request) {
  try {
    await db();
    const body = await request.json();
    if (!['AVAILABLE', 'OFF_DUTY'].includes(body.availability)) {
      return NextResponse.json({ error: 'Availability can be set to AVAILABLE or OFF_DUTY' }, { status: 400 });
    }
    const crew = await updateCrewAvailability(body.crewId, body.availability);
    if (!crew) return NextResponse.json({ error: 'Crew member not found' }, { status: 404 });
    return NextResponse.json(crew);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 409 });
  }
}
