import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const {
      drift = 0,
      speedModifier = 0,
      ppa = 0.082,
      airDensity = 1.225,
      pitchAsymmetry = 0.0,
      gearboxBearingTemp = 58.0,
      turbulenceIntensity = 10.0,
    } = await req.json();

    const fleetRatedKW = 16840;
    const densityRatio = airDensity > 0 ? airDensity / 1.225 : 1.0;
    const windFactor = Math.max(0.4, 1 + speedModifier * 0.015);
    const nominalFleetPower = fleetRatedKW * windFactor * densityRatio;

    // Aerodynamic yaw misalignment loss: cos³(θ)
    const directionFactor = Math.pow(Math.cos((Math.abs(drift) * Math.PI) / 180), 3);
    const yawLossKW = nominalFleetPower * (1 - directionFactor);

    // Blade pitch asymmetry loss
    const pitchLossKW = nominalFleetPower * Math.min(0.25, pitchAsymmetry * 0.065);

    // Drivetrain thermal drag (bearing oil shear breakdown above 60°C)
    const thermalLossKW = Math.max(0, (gearboxBearingTemp - 60) * 14);

    // Ambient turbulence intensity aerodynamic stall deficit
    const turbulenceLossKW = Math.max(0, (turbulenceIntensity - 8) * 9.5);

    // Total fleet power deficit (kW)
    const totalDeficitKW = Math.min(nominalFleetPower * 0.95, yawLossKW + pitchLossKW + thermalLossKW + turbulenceLossKW);

    // Daily & annual financial projections
    const dailyLossUSD = Math.round((totalDeficitKW * 24 * ppa) / 10) * 10;
    const dailyLossINR = Math.round(dailyLossUSD * 84);
    const annualRecoverableUSD = Math.round(dailyLossUSD * 365.25);
    const annualRecoverableINR = Math.round(dailyLossINR * 365.25);

    // Mechanical stress score (0-100)
    const mechanicalStressScore = Math.min(
      100,
      Math.max(
        10,
        Math.round(
          12 +
            Math.abs(drift) * 1.1 +
            pitchAsymmetry * 20 +
            Math.max(0, gearboxBearingTemp - 58) * 1.4 +
            (turbulenceIntensity - 5) * 1.5
        )
      )
    );

    const fleetEfficiencyPct = Math.max(50, +(((nominalFleetPower - totalDeficitKW) / nominalFleetPower) * 100).toFixed(1));

    return NextResponse.json({
      dailyLossUSD,
      dailyLossINR,
      annualRecoverableUSD,
      annualRecoverableINR,
      deficitKW: Math.round(totalDeficitKW),
      fleetEfficiencyPct,
      mechanicalStressScore,
      velocity: +(10 * windFactor).toFixed(1),
      directionFactor: +directionFactor.toFixed(3),
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 400 });
  }
}
