# The Invisible Drag Detector

Next.js wind turbine maintenance dashboard with MongoDB persistence and an optional Python/XGBoost expected-power inference service.

## Run the complete local app

You need Node.js 20+, Python 3.10+ and MongoDB Community Server. MongoDB Compass is only the visual client; install/start MongoDB Server separately. The app and Compass must use the same connection string.

1. Install MongoDB Community Server and start the MongoDB service. Install/open MongoDB Compass and connect to `mongodb://127.0.0.1:27017`.
2. In the project root, copy `.env.example` to `.env.local`. For a local server use `MONGODB_URI=mongodb://127.0.0.1:27017/invisible-drag-detector`. If using Atlas, paste its connection URI instead (URL-encode the password).
3. In a project-root terminal, install the frontend dependencies and initialize the demo data first:

   ```powershell
   npm install
   npm run seed
   ```

4. Open a terminal in `ml-service` and create/install its environment:

   ```powershell
   py -3 -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

   If Python launcher `py` is unavailable, use `python` in the commands.

5. Import the supplied real Kelmarsh SCADA archive into MongoDB. Run this from the same `ml-service` terminal (use the ZIP's actual path):

   ```powershell
   python import_scada.py "C:\Users\sumay\Downloads\Kelmarsh_SCADA_2016_3082.zip"
   ```

   This reads the six turbine CSVs from the ZIP without extracting them, imports measured readings and manufacturer potential power into `scada_telemetry`, and adds the six SCADA turbines to `turbines`. It only replaces earlier records marked `dataSource=SCADA`; it leaves demo records, crews, and work orders intact. Importing all six files may take several minutes. The app automatically switches to the imported six-turbine fleet when those records exist.

6. Start the optional model service in that same terminal and leave it running:

   ```powershell
   python service.py
   ```

   Check `http://127.0.0.1:8001/health` in a browser.

7. Open a second terminal in the project root and run:

   ```powershell
   npm run dev
   ```

8. Open `http://localhost:3000`. AI Diagnostics will show measured SCADA power, the source's manufacturer potential-power value, and their observed gap. It replays the next available 10-minute record every 30 seconds. In Compass, select database `invisible-drag-detector` and refresh the collection list.

For production, use `npm run build` then `npm start`, keep the Python service running, and set `MONGODB_URI` and `ML_SERVICE_URL` in the server environment. `.env.example` documents both. `ML_SERVICE_URL` defaults to `http://127.0.0.1:8001`.

## Supplied ML model

The included `ml-service/model/xgb_expected_normal_power_model.joblib` is the model from the provided archive. It predicts expected normal power, not yaw error, structural stress, or root cause. When SCADA mode is active, the service uses the source CSV's density-adjusted wind speed, manufacturer potential-power curve, blade pitch, rotor speed, generator RPM, ambient temperature, wind direction, and timestamp.

The source archive reports test MAE 18.552 kW, RMSE 29.937 kW, R² 0.9977 for a healthy test cohort from six Kelmarsh Senvion MM92 turbines (2.05 MW). Those metrics do not establish accuracy on this app's dataset. The supplied artifact loaded, but a tested 2016 SCADA sample still produced a negative expected-power value. The service rejects out-of-range ML estimates rather than inventing a number. The measured power, manufacturer potential, and observed gap remain real CSV readings and display independently of the ML estimate. The ML baseline needs artifact/training validation before its output can be trusted. It never commands turbine hardware.

If the Python model service is stopped, real CSV readings continue to replay; only the ML estimate remains unavailable. Without an imported SCADA archive, the app uses demo telemetry.

## MongoDB collections

- `turbines`: seeded fleet and latest measurements including ML expected power and ML residual.
- `scada_telemetry`: demo records and imported SCADA readings, including measured power and manufacturer potential-power fields.
- `workorders`: automatic/manual maintenance dispatch and progress.
- `crews`: demo roster and availability.

Compass connects to MongoDB. It does not host the database. To use Atlas instead, create an Atlas cluster, allow your client IP in Network Access, create a database user, copy the Node.js connection URI, and set it as `MONGODB_URI` before starting Next.js.

## Existing app features

- Responsive turbine fleet and AI Diagnostics with all turbine selectors
- Interactive 3D turbine, power-curve diagnostics, and wind scenario simulator
- Maintenance Advisor, ranked work queue, crew tracking, and automated ticket assignment over 90/100 stress
- Demo roster and seeded high-stress turbines (WTG-011 and WTG-012)

For always-on production monitoring, replace historical replay with a secured live SCADA ingestion worker, protect APIs with authentication, and configure indexes/retention for telemetry volume. SMS dispatch also needs a real provider integration.
