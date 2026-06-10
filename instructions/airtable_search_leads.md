# Workflow Reference: airtable_search_leads

## Purpose
Searches for leads in the Airtable database using query parameter filters, sorted by rating in descending order, within a Next.js application.

## Files
- Reference Instruction: `instructions/airtable_search_leads.md`
- Service Logic: `src/services/airtable.js`
- API Route: `src/pages/api/search-leads.js` (or app router equivalent)

## Input
- Query Parameters:
  - `city` (string, optional): Filter by city (performs a substring search on the address field)
  - `service` (string, optional): Filter by type of service (case-insensitive exact match)
  - `minRating` (float, optional): Filter by minimum rating (rating >= value)
  - `status` (string, optional, default: "lead"): Filter by lead status
  - `count` (integer, optional, default: 10): Maximum number of results to return
- Environment Variables (Server-side only):
  - `AIRTABLE_ACCESS_TOKEN`: Personal Access Token with scope `data.records:read`
  - `AIRTABLE_BASE_ID`: Airtable Base ID
  - `AIRTABLE_TABLE_NAME`: Airtable Table Name (e.g. "Leads")

## Steps
1. **Load Configuration**: Retrieve credentials from `process.env`. If missing, return a server error (500).
2. **Parse Query Parameters**: Extract search filters (`city`, `service`, `minRating`, `status`, `count`) from incoming API request query parameters.
3. **Construct filterByFormula**: Build an Airtable-compatible formula based on provided parameters:
   - Match service: `LOWER({service}) = 'service_name'` (lowercased)
   - Match city in address: `SEARCH('city_name', LOWER({address}))` (lowercased)
   - Match minimum rating: `{rating} >= min_rating_value`
   - Match status: `{status} = 'status_value'`
   - Combine filters using `AND(filter1, filter2, ...)` if multiple filters are supplied.
4. **Construct API Request**: Formulate API GET request to `https://api.airtable.com/v0/{base_id}/{table_name}`.
   - Include URL query parameters:
     - `filterByFormula`
     - `sort[0][field] = rating`
     - `sort[0][direction] = desc`
   - Add Authorization Header: `Authorization: Bearer {AIRTABLE_ACCESS_TOKEN}`.
5. **Execute and Paginate**: Call the endpoint. If results span multiple pages and the requested `count` is not met, follow pagination links (`offset`).
6. **Limit and Respond**: Trim the list to the requested `count` size and return results as JSON to the client.

## Output
- JSON array of matching records with their fields and Airtable record ID.
