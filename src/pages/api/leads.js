import { fetchAllLeads, createLead } from "../../services/airtable";

// Generous mock dataset representing typical lead data
const MOCK_LEADS = [
  { id: "rec1", name: "Miami Plumbing Masters", service: "Plumbers", address: "102 Main St, Miami, FL", website: "https://miamiplumbing.com", rating: 4.8, phone: "305-555-0101", email: "info@miamiplumbing.com", date_created: "2026-06-01", status: "Won", revenue: 4500 },
  { id: "rec2", name: "South Electricians", service: "Electricians", address: "204 Palm Ave, Miami, FL", website: "https://southelectric.com", rating: 4.2, phone: "305-555-0102", email: "contact@southelectric.com", date_created: "2026-06-02", status: "Won", revenue: 3200 },
  { id: "rec3", name: "Orlando AC Cooling", service: "HVAC", address: "405 Orange Dr, Orlando, FL", website: "https://orlandocooling.com", rating: 4.5, phone: "407-555-0103", email: "sales@orlandocooling.com", date_created: "2026-06-03", status: "lead", revenue: 0 },
  { id: "rec4", name: "Tampa Roofers LLC", service: "Roofers", address: "789 Bay St, Tampa, FL", website: "https://tamparoofers.com", rating: 3.9, phone: "813-555-0104", email: "hello@tamparoofers.com", date_created: "2026-06-04", status: "Won", revenue: 8500 },
  { id: "rec5", name: "Miami AC Pros", service: "HVAC", address: "900 Brickell Ave, Miami, FL", website: "https://miamiacpros.com", rating: 4.9, phone: "305-555-0105", email: "support@miamiacpros.com", date_created: "2026-06-05", status: "Lost", revenue: 0 },
  { id: "rec6", name: "Orlando Electrical Pros", service: "Electricians", address: "333 Lake Eola Blvd, Orlando, FL", website: "https://orlandoelectric.com", rating: 4.6, phone: "407-555-0106", email: "info@orlandoelectric.com", date_created: "2026-06-06", status: "Won", revenue: 1500 },
  { id: "rec7", name: "Tampa Plumbers & Drains", service: "Plumbers", address: "505 River Rd, Tampa, FL", website: "https://tampaplumbing.com", rating: 3.5, phone: "813-555-0107", email: "support@tampaplumbing.com", date_created: "2026-06-07", status: "lead", revenue: 0 },
  { id: "rec8", name: "Miami Roof Systems", service: "Roofers", address: "12 Biscayne Blvd, Miami, FL", website: null, rating: 4.0, phone: "305-555-0108", email: null, date_created: "2026-06-08", status: "Won", revenue: 12000 },
  { id: "rec9", name: "Jacksonville Plumbers", service: "Plumbers", address: "100 Duval St, Jacksonville, FL", website: "https://jacksonvilleplumbing.com", rating: 4.4, phone: "904-555-0109", email: "leads@jacksonvilleplumbing.com", date_created: "2026-06-09", status: "lead", revenue: 0 },
  { id: "rec10", name: "Orlando Roofing Co", service: "Roofers", address: "800 Sunport Dr, Orlando, FL", website: "https://orlandoroofing.com", rating: 4.7, phone: "407-555-0110", email: "contact@orlandoroofing.com", date_created: "2026-06-10", status: "Lost", revenue: 0 }
];

export default async function handler(req, res) {
  const token = process.env.AIRTABLE_ACCESS_TOKEN;
  const baseId = process.env.AIRTABLE_BASE_ID;
  const tableName = process.env.AIRTABLE_TABLE_NAME;

  // Check if credentials are set, if not fallback to mock data for demo mode
  const isDemo = !token || !baseId || !tableName;

  if (req.method === 'GET') {
    try {
      if (isDemo) {
        console.warn("Airtable environment variables are not configured. Falling back to Demo/Mock leads dataset.");
        return res.status(200).json({
          leads: MOCK_LEADS,
          demoMode: true,
          message: "Demo Mode Active: Please configure AIRTABLE_ACCESS_TOKEN, AIRTABLE_BASE_ID, and AIRTABLE_TABLE_NAME in your environment to load live data."
        });
      }

      const leads = await fetchAllLeads();
      return res.status(200).json({
        leads,
        demoMode: false
      });
    } catch (error) {
      console.error("API Error fetching leads:", error);
      return res.status(500).json({
        error: 'Failed to fetch lead data from Airtable.',
        details: error.message,
        // Provide mock data even on failure so user has a working demo UI
        leads: MOCK_LEADS,
        demoMode: true,
        fallbackActive: true
      });
    }
  } else if (req.method === 'POST') {
    try {
      const { name, service, address, revenue, rating, status } = req.body;

      if (!name) {
        return res.status(400).json({ error: "Business Name is required." });
      }

      if (isDemo) {
        const newMockLead = {
          id: "mock_" + Math.random().toString(36).substring(2, 9),
          name,
          service: service || "Unknown",
          address: address || "",
          website: null,
          rating: rating ? parseFloat(rating) : null,
          phone: null,
          email: null,
          date_created: new Date().toISOString().split('T')[0],
          status: status || "lead",
          revenue: revenue ? parseFloat(revenue) : 0
        };

        MOCK_LEADS.unshift(newMockLead);

        return res.status(201).json({
          lead: newMockLead,
          demoMode: true,
          message: "Created mock lead successfully in memory."
        });
      }

      // Live mode - call createLead
      const createdRecord = await createLead({ name, service, address, revenue, rating, status });
      if (!createdRecord) {
        throw new Error("Failed to create record in Airtable");
      }

      const fields = createdRecord.fields || {};
      const mappedLead = {
        id: createdRecord.id,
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
        revenue: fields.revenue ? parseFloat(fields.revenue) : 0,
      };

      return res.status(201).json({
        lead: mappedLead,
        demoMode: false
      });
    } catch (error) {
      console.error("API Error creating lead:", error);
      return res.status(500).json({
        error: 'Failed to create lead in Airtable.',
        details: error.message
      });
    }
  } else {
    return res.status(405).json({ error: 'Method not allowed' });
  }
}
