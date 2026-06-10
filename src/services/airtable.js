/**
 * Service to interact with the Airtable API.
 */

/**
 * Fetches all leads from the configured Airtable base and table.
 * Supports pagination to retrieve all records.
 * 
 * @returns {Promise<Array>} List of mapped lead objects.
 */
export async function fetchAllLeads() {
  const token = process.env.AIRTABLE_ACCESS_TOKEN;
  const baseId = process.env.AIRTABLE_BASE_ID;
  const tableName = process.env.AIRTABLE_TABLE_NAME;

  if (!token || !baseId || !tableName) {
    throw new Error("Missing Airtable configurations. Please check process.env.");
  }

  let allRecords = [];
  let offset = null;
  const encodedTable = encodeURIComponent(tableName);

  do {
    let url = `https://api.airtable.com/v0/${baseId}/${encodedTable}`;
    if (offset) {
      url += `?offset=${offset}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Airtable API Error [${response.status}]: ${errorText}`);
    }

    const data = await response.json();
    const records = data.records || [];
    
    // Map records to a standard lead schema
    const mapped = records.map(record => {
      const fields = record.fields || {};
      return {
        id: record.id,
        name: fields.name || "N/A",
        service: fields.service || "Unknown",
        address: fields.address || "",
        website: fields.website || null,
        rating: fields.rating ? parseFloat(fields.rating) : null,
        phone: fields.phone || null,
        email: fields.email || null,
        date_created: fields.date_created || "",
        status: (fields.status || "lead").toLowerCase().includes("won")
          ? "Won"
          : (fields.status || "lead").toLowerCase().includes("lost")
            ? "Lost"
            : "Lead",
        // Extract revenue if present (must be a number), defaulting to 0 for non-won leads
        revenue: fields.revenue ? parseFloat(fields.revenue) : 0,
      };
    });

    allRecords = allRecords.concat(mapped);
    offset = data.offset;
  } while (offset);

  return allRecords;
}

/**
 * Creates a new lead in the configured Airtable base and table.
 * 
 * @param {Object} leadData The lead details.
 * @returns {Promise<Object>} The created record fields.
 */
export async function createLead(leadData) {
  const token = process.env.AIRTABLE_ACCESS_TOKEN;
  const baseId = process.env.AIRTABLE_BASE_ID;
  const tableName = process.env.AIRTABLE_TABLE_NAME;

  if (!token || !baseId || !tableName) {
    throw new Error("Missing Airtable configurations. Please check process.env.");
  }

  const encodedTable = encodeURIComponent(tableName);
  const url = `https://api.airtable.com/v0/${baseId}/${encodedTable}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      records: [
        {
          fields: {
            name: leadData.name,
            service: leadData.service || "Unknown",
            address: leadData.address || "",
            revenue: parseFloat(leadData.revenue) || 0,
            rating: leadData.rating ? parseFloat(leadData.rating) : null,
            status: leadData.status || "lead",
            date_created: new Date().toISOString().split('T')[0]
          }
        }
      ]
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Airtable API Error [${response.status}]: ${errorText}`);
  }

  const data = await response.json();
  return data.records?.[0] || null;
}
