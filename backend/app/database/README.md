# WinterTrip AI — DynamoDB Database Module

Isolated DynamoDB data-access, schema, seed, and test module for WinterTrip AI.

## 1. Tables & Region (Development)

- **AWS Region**: `ap-south-1` (Asia Pacific – Mumbai)
- **Tables**:
  - `WT_Users_dev` (`PK`, `SK`) — `GSI1_MembershipsByUser` (`GSI1PK`, `GSI1SK`, Projection: `ALL`)
  - `WT_Trips_dev` (`PK`, `SK`) — `GSI1_TripsByUser` (`GSI1PK`, `GSI1SK`, Projection: `INCLUDE`), `GSI2_TripsByGroup` (`GSI2PK`, `GSI2SK`, Projection: `ALL`), **TTL enabled** on `ttl_epoch`
  - `WT_Destinations_dev` (`PK`, `SK`) — `GSI1_ByCountry` (`GSI1PK`, `GSI1SK`, Projection: `ALL`), `GSI2_ByRegion` (`GSI2PK`, `GSI2SK`, Projection: `ALL`)

## 2. Environment Variables

- `AWS_REGION` (default: `ap-south-1`)
- `WT_USERS_TABLE` (default: `WT_Users_dev`)
- `WT_TRIPS_TABLE` (default: `WT_Trips_dev`)
- `WT_DESTINATIONS_TABLE` (default: `WT_Destinations_dev`)
- `WT_DATA_ORIGIN` (`SAMPLE` or `PRODUCTION`, default: `SAMPLE`)
- `DYNAMODB_ENDPOINT_URL` (optional, e.g. `http://localhost:8000` for DynamoDB Local)

## 3. Usage

```python
from backend.app.database.schema import create_dev_tables
from backend.app.database.seed import seed_development_data
from backend.app.database.repository import WinterTripRepository

create_dev_tables()
seed_development_data()
repo = WinterTripRepository()
```

## 4. Tests

```bash
python -m pytest backend/app/database/tests/test_database.py
```
