# Workflow Reference: airtable_save_leads

## Purpose
Uploads scraped leads from the client request to Airtable within a Next.js application context.

## Files
- Reference Instruction: `instructions/airtable_save_leads.md`
- Service Logic: `src/services/airtable.js`
- API Route: `src/pages/api/save-leads.js` (or app router equivalent)

## Input
- Request Payload: A JSON array of leads to be saved.
  - Each lead must include: `name`, `service`, `address`, `website` (optional), `rating` (optional), `date_created`, `status` (default: "lead").
- Environment Variables (Server-side only):
  - `AIRTABLE_ACCESS_TOKEN`: Personal Access Token with scopes `data.records:write` and `data.records:read`
  - `AIRTABLE_BASE_ID`: Airtable Base ID
  - `AIRTABLE_TABLE_NAME`: Airtable Table Name (e.g. "Leads")

## Steps
1. **Load Configuration**: Read Airtable credentials (`AIRTABLE_ACCESS_TOKEN`, `AIRTABLE_BASE_ID`, `AIRTABLE_TABLE_NAME`) from `process.env`. Return an internal server error (500) if any configuration is missing.
2. **Validate Request**: Validate that the request body contains a non-empty array of leads. Reject invalid payloads with a client error (400).
3. **Batch Records**: Group the leads into batches of up to 10 records (adhering to the Airtable API rate/limit rules for batch record creation).
4. **Format & Send**: For each batch:
   - Map properties to the Airtable expected payload structure:
     ```json
     {
       "records": [
         {
           "fields": {
             "name": "Lead Name",
             "service": "Service Type",
             "address": "123 Main St",
             "website": "http://example.com",
             "rating": 4.5,
             "date_created": "2026-06-10",
             "status": "lead"
           }
         }
       ]
     }
     ```
   - Execute a POST request via fetch/HTTP client to `https://api.airtable.com/v0/{base_id}/{table_name}`.
   - Include authorization header: `Authorization: Bearer {AIRTABLE_ACCESS_TOKEN}`.
5. **Handle Response**: Confirm status of each batch and return a JSON summary indicating success and the number of records successfully uploaded.

## Output
- Successfully created records in the target Airtable base.
- JSON response sent back to the frontend/client.
