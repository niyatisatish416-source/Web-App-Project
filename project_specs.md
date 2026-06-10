# Project Specifications: Lead Analytics Dashboard

## Objective
Build a simple, high-fidelity analytics dashboard for lead tracking. The application will fetch lead data from Airtable and present key sales performance indicators (KPIs) and breakdown charts in a clean, modern responsive web interface.

## Users
- Sales Managers and Business Operations leads who want to monitor lead conversion, revenue distribution, and performance metrics by city and service type.

## Core Features
1. **Airtable Integration**:
   - Retrieve all lead tracking data from the configured Airtable base and table.
2. **Key Performance Indicators (KPIs)**:
   - **Total Leads**: Count of all leads.
   - **Total Revenue**: Sum of value/revenue from won contracts.
   - **Contracts Won**: Count of leads with status of a won contract.
   - **Contract Won Conv Rate (%)**: Percentage of total leads that are won (Won / Total * 100).
3. **Analytics Visualization (Bar Charts)**:
   - **Revenue by City**: Total revenue grouped by business city.
   - **Closing Rate by City**: Conversion rate (%) of won contracts grouped by city.
   - **Revenue by Service**: Total revenue grouped by service type (e.g. plumbers, electricians).
   - **Closing Rate by Service**: Conversion rate (%) grouped by service type.
4. **Interactive Filters**:
   - **Rating Range Filter**: Filter leads by their Google Maps rating range (e.g., 1.0 to 5.0).
   - **Date Range Filter**: Select start and end dates to filter leads by their creation date.
   - **Services Filter**: Multi-select or dropdown to filter by specific service types.

## Lead Data Schema (Reference)
Each lead retrieved from Airtable is expected to contain:
- `name` (string): Business Name
- `service` (string): Category of service (e.g. "plumbers")
- `address` (string): Full address (used to parse City)
- `website` (string): Website URL
- `rating` (float): Google Maps rating
- `date_created` (string): Date lead was created / scraped (YYYY-MM-DD)
- `status` (string): Status of the lead (e.g., "lead", "Won", "Lost")
- `revenue` (number): Revenue generated if the contract is won

## Technical Requirements
- **Framework**: Next.js (Pages router: `src/pages`)
- **Styling**: Vanilla CSS (Premium responsive design, custom styling system, CSS variables)
- **Database**: Airtable API integration via `src/services/airtable.js`
- **APIs**:
  - `GET /api/leads` - Server-side route fetching all records from Airtable.

## Constraints
- **Security**: No hardcoded API keys. All keys (Airtable access token, Base ID) must be stored in `.env` and accessed only on the server side.
- **Vanilla CSS**: No TailwindCSS or unnecessary charting libraries. Build custom, animated SVG bar charts for maximum visual quality, responsiveness, and performance control.

## Definition of Done
- Complete API route to fetch data from Airtable.
- Dashboard UI displaying the 4 KPI cards and 4 custom bar charts.
- Functioning filters for rating range, date range, and service type.
- Clean loading states, error states, and empty states.
- Fully responsive design compatible with desktop and mobile screens.
