import { useState, useEffect, useMemo } from "react";
import Head from "next/head";

export default function Home() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [demoMode, setDemoMode] = useState(false);
  const [demoMessage, setDemoMessage] = useState("");

  // Filters State
  const [minRating, setMinRating] = useState(1.0);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedServices, setSelectedServices] = useState([]);

  // Modal & Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [formService, setFormService] = useState("Plumbing");
  const [formAddress, setFormAddress] = useState("");
  const [formRevenue, setFormRevenue] = useState("");
  const [formRating, setFormRating] = useState("4.0");
  const [formStatus, setFormStatus] = useState("Lead");
  const [formSubmitError, setFormSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch data function
  const loadData = async () => {
    try {
      const res = await fetch("/api/leads");
      if (!res.ok) {
        throw new Error(`Failed to fetch leads: Status ${res.status}`);
      }
      const data = await res.json();
      setLeads(data.leads || []);
      setDemoMode(!!data.demoMode);
      setDemoMessage(data.message || "");
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fetch leads on mount
  useEffect(() => {
    loadData();
  }, []);

  const handleOpenModal = () => {
    setFormName("");
    setFormService("Plumbing");
    setFormAddress("");
    setFormRevenue("");
    setFormRating("4.0");
    setFormStatus("Lead");
    setFormSubmitError("");
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormSubmitError("");

    if (!formName.trim()) {
      setFormSubmitError("Business Name is required.");
      return;
    }
    if (!formRevenue || isNaN(formRevenue) || parseFloat(formRevenue) < 0) {
      setFormSubmitError("Deal Value must be a valid non-negative number.");
      return;
    }
    const parsedRating = parseFloat(formRating);
    if (formRating && (isNaN(parsedRating) || parsedRating < 0 || parsedRating > 5.0)) {
      setFormSubmitError("Rating must be between 0.0 and 5.0.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formName.trim(),
          service: formService,
          address: formAddress.trim(),
          revenue: parseFloat(formRevenue),
          rating: formRating ? parseFloat(formRating) : null,
          status: formStatus,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || `Server error: ${res.status}`);
      }

      await loadData();
      setIsModalOpen(false);
    } catch (err) {
      console.error("Failed to create lead:", err);
      setFormSubmitError(err.message || "Failed to create lead.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper: Extract city from address, handling international and US formatting
  const getCity = (address) => {
    if (!address) return "Unknown";
    const parts = address.split(",").map((p) => p.trim()).filter(Boolean);
    if (parts.length < 2) return "Other";

    const lastPart = parts[parts.length - 1].toLowerCase();
    const countries = [
      "india",
      "canada",
      "usa",
      "united states",
      "uk",
      "united kingdom",
      "germany",
      "australia",
    ];

    if (countries.includes(lastPart) && parts.length >= 3) {
      return parts[parts.length - 3];
    }
    return parts[parts.length - 2];
  };

  // Extract all unique services from the full dataset for filter options
  const allServices = useMemo(() => {
    const servicesSet = new Set(leads.map((l) => l.service).filter(Boolean));
    return Array.from(servicesSet);
  }, [leads]);

  // Handle service checkbox changes
  const handleServiceChange = (service) => {
    setSelectedServices((prev) =>
      prev.includes(service) ? prev.filter((s) => s !== service) : [...prev, service]
    );
  };

  // Apply filters to leads list
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      // 1. Rating Filter
      if (lead.rating !== null && lead.rating < minRating) {
        return false;
      }

      // 2. Date Range Filter
      if (lead.date_created) {
        const leadDate = new Date(lead.date_created);
        if (startDate && new Date(startDate) > leadDate) {
          return false;
        }
        if (endDate && new Date(endDate) < leadDate) {
          return false;
        }
      }

      // 3. Services Filter
      if (selectedServices.length > 0 && !selectedServices.includes(lead.service)) {
        return false;
      }

      return true;
    });
  }, [leads, minRating, startDate, endDate, selectedServices]);

  // Calculate KPIs based on filtered data
  const kpis = useMemo(() => {
    const total = filteredLeads.length;
    let won = 0;
    let revenue = 0;

    filteredLeads.forEach((lead) => {
      const isWon = lead.status?.toLowerCase() === "won";
      if (isWon) {
        won++;
        revenue += lead.revenue || 0;
      }
    });

    const convRate = total > 0 ? ((won / total) * 100).toFixed(1) : "0.0";

    return {
      total,
      won,
      revenue,
      convRate,
    };
  }, [filteredLeads]);

  // Grouped Chart Data Calculations
  const chartData = useMemo(() => {
    const cityMap = {};
    const serviceMap = {};

    filteredLeads.forEach((lead) => {
      const city = getCity(lead.address);
      const service = lead.service || "Other";
      const isWon = lead.status?.toLowerCase() === "won";
      const revenue = lead.revenue || 0;

      // Group by City
      if (!cityMap[city]) {
        cityMap[city] = { total: 0, won: 0, revenue: 0 };
      }
      cityMap[city].total++;
      if (isWon) {
        cityMap[city].won++;
        cityMap[city].revenue += revenue;
      }

      // Group by Service
      if (!serviceMap[service]) {
        serviceMap[service] = { total: 0, won: 0, revenue: 0 };
      }
      serviceMap[service].total++;
      if (isWon) {
        serviceMap[service].won++;
        serviceMap[service].revenue += revenue;
      }
    });

    // Helper to format map into sorted array list
    const parseMap = (map, labelKey) => {
      return Object.entries(map).map(([key, val]) => {
        const rate = val.total > 0 ? (val.won / val.total) * 100 : 0;
        return {
          [labelKey]: key,
          total: val.total,
          won: val.won,
          revenue: val.revenue,
          closingRate: parseFloat(rate.toFixed(1)),
        };
      });
    };

    const cityData = parseMap(cityMap, "city");
    const serviceData = parseMap(serviceMap, "service");

    return {
      revenueByCity: [...cityData].sort((a, b) => b.revenue - a.revenue),
      closingRateByCity: [...cityData].sort((a, b) => b.closingRate - a.closingRate),
      revenueByService: [...serviceData].sort((a, b) => b.revenue - a.revenue),
      closingRateByService: [...serviceData].sort((a, b) => b.closingRate - a.closingRate),
    };
  }, [filteredLeads]);

  // Helper: Find max value in list for chart scale calculation
  const getMaxVal = (list, key) => {
    if (list.length === 0) return 1;
    return Math.max(...list.map((item) => item[key]));
  };

  const maxRevenueCity = useMemo(() => getMaxVal(chartData.revenueByCity, "revenue"), [chartData]);
  const maxClosingRateCity = useMemo(() => getMaxVal(chartData.closingRateByCity, "closingRate"), [chartData]);
  const maxRevenueService = useMemo(() => getMaxVal(chartData.revenueByService, "revenue"), [chartData]);
  const maxClosingRateService = useMemo(() => getMaxVal(chartData.closingRateByService, "closingRate"), [chartData]);

  if (loading) {
    return (
      <div className="loader-container">
        <div className="spinner"></div>
        <p style={{ color: "var(--text-secondary)" }}>Loading lead analysis dashboard...</p>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Sales Lead Analytics Dashboard</title>
        <meta name="description" content="Premium lead analytics dashboard powered by Airtable" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="dashboard-container">
        {/* Header */}
        <header className="dashboard-header">
          <div className="dashboard-title-area">
            <h1>Lead Tracking Analytics</h1>
            <p>Monitor lead acquisition, revenue generation, and conversion rates</p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <button className="btn-open-modal" onClick={handleOpenModal}>
              Create Lead
            </button>
            {demoMode ? (
              <div className="badge badge-demo">
                <span className="pulse-dot"></span>
                Demo Dataset Mode
              </div>
            ) : (
              <div className="badge badge-live">
                <span className="pulse-dot"></span>
                Airtable Live Synced
              </div>
            )}
          </div>
        </header>

        {/* Info Box if Demo Mode */}
        {demoMode && demoMessage && (
          <div style={{
            background: "rgba(245, 158, 11, 0.05)",
            border: "1px solid rgba(245, 158, 11, 0.15)",
            borderRadius: "12px",
            padding: "16px 20px",
            fontSize: "0.9rem",
            color: "var(--accent-amber)"
          }}>
            <strong>Heads Up:</strong> {demoMessage}
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="alert-error">
            <strong>System Error:</strong>
            <p>{error}</p>
          </div>
        )}

        {/* Filters */}
        <section className="glass-card filters-panel">
          <h2 style={{ fontSize: "1.1rem", fontWeight: "600", color: "var(--text-primary)" }}>Filter Controls</h2>
          <div className="filters-grid">
            {/* Date Range */}
            <div className="filter-group">
              <label>Date Range</label>
              <div className="date-range-container">
                <input
                  type="date"
                  className="filter-control"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  placeholder="Start Date"
                />
                <span style={{ color: "var(--text-muted)" }}>to</span>
                <input
                  type="date"
                  className="filter-control"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  placeholder="End Date"
                />
              </div>
            </div>

            {/* Rating Filter */}
            <div className="filter-group">
              <label>Minimum Google Rating</label>
              <div className="slider-container">
                <input
                  type="range"
                  min="1.0"
                  max="5.0"
                  step="0.1"
                  className="filter-control"
                  style={{ padding: 0, height: "8px", background: "rgba(255,255,255,0.1)", cursor: "pointer" }}
                  value={minRating}
                  onChange={(e) => setMinRating(parseFloat(e.target.value))}
                />
                <span className="slider-value">{minRating.toFixed(1)} ★</span>
              </div>
            </div>

            {/* Services Filter */}
            <div className="filter-group">
              <label>Services</label>
              <div className="service-checkboxes-grid">
                {allServices.length === 0 ? (
                  <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>No services found</p>
                ) : (
                  allServices.map((service) => (
                    <label key={service} className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={selectedServices.includes(service)}
                        onChange={() => handleServiceChange(service)}
                      />
                      {service}
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        {/* KPI Grid */}
        <section className="kpi-grid">
          <div className="glass-card kpi-card" style={{ "--accent-gradient": "var(--accent-blue)" }}>
            <span className="kpi-label">Total Leads</span>
            <span className="kpi-value">{kpis.total}</span>
          </div>
          <div className="glass-card kpi-card" style={{ "--accent-gradient": "var(--accent-green)" }}>
            <span className="kpi-label">Total Revenue</span>
            <span className="kpi-value">${kpis.revenue.toLocaleString()}</span>
          </div>
          <div className="glass-card kpi-card" style={{ "--accent-gradient": "var(--accent-purple)" }}>
            <span className="kpi-label">Contracts Won</span>
            <span className="kpi-value">{kpis.won}</span>
          </div>
          <div className="glass-card kpi-card" style={{ "--accent-gradient": "var(--accent-amber)" }}>
            <span className="kpi-label">Contract Won Conv Rate</span>
            <span className="kpi-value">{kpis.convRate}%</span>
          </div>
        </section>

        {/* Charts Section */}
        <section className="charts-grid">
          {/* Revenue by City */}
          <div className="glass-card">
            <h3 className="chart-title">
              Revenue by City
              <span className="chart-subtitle">Total sales revenue</span>
            </h3>
            <div className="chart-container">
              {chartData.revenueByCity.length === 0 ? (
                <div className="empty-chart-message">No data available for the active filters.</div>
              ) : (
                chartData.revenueByCity.map((item) => (
                  <div key={item.city} className="bar-chart-row">
                    <span className="bar-label" title={item.city}>{item.city}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(item.revenue / maxRevenueCity) * 100}%`,
                          "--chart-color": "var(--accent-blue)"
                        }}
                      ></div>
                    </div>
                    <span className="bar-value">${item.revenue.toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Closing Rate by City */}
          <div className="glass-card">
            <h3 className="chart-title">
              Closing Rate by City
              <span className="chart-subtitle">Contract conversion rate (%)</span>
            </h3>
            <div className="chart-container">
              {chartData.closingRateByCity.length === 0 ? (
                <div className="empty-chart-message">No data available for the active filters.</div>
              ) : (
                chartData.closingRateByCity.map((item) => (
                  <div key={item.city} className="bar-chart-row">
                    <span className="bar-label" title={item.city}>{item.city}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(item.closingRate / maxClosingRateCity) * 100}%`,
                          "--chart-color": "var(--accent-purple)"
                        }}
                      ></div>
                    </div>
                    <span className="bar-value">{item.closingRate}%</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Revenue by Service */}
          <div className="glass-card">
            <h3 className="chart-title">
              Revenue by Service
              <span className="chart-subtitle">Sales revenue per trade category</span>
            </h3>
            <div className="chart-container">
              {chartData.revenueByService.length === 0 ? (
                <div className="empty-chart-message">No data available for the active filters.</div>
              ) : (
                chartData.revenueByService.map((item) => (
                  <div key={item.service} className="bar-chart-row">
                    <span className="bar-label" title={item.service}>{item.service}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(item.revenue / maxRevenueService) * 100}%`,
                          "--chart-color": "var(--accent-green)"
                        }}
                      ></div>
                    </div>
                    <span className="bar-value">${item.revenue.toLocaleString()}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Closing Rate by Service */}
          <div className="glass-card">
            <h3 className="chart-title">
              Closing Rate by Service
              <span className="chart-subtitle">Category conversion rate (%)</span>
            </h3>
            <div className="chart-container">
              {chartData.closingRateByService.length === 0 ? (
                <div className="empty-chart-message">No data available for the active filters.</div>
              ) : (
                chartData.closingRateByService.map((item) => (
                  <div key={item.service} className="bar-chart-row">
                    <span className="bar-label" title={item.service}>{item.service}</span>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${(item.closingRate / maxClosingRateService) * 100}%`,
                          "--chart-color": "var(--accent-amber)"
                        }}
                      ></div>
                    </div>
                    <span className="bar-value">{item.closingRate}%</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Detailed Table */}
        <section className="glass-card table-card">
          <div className="table-header-row">
            <h3 style={{ fontSize: "1.1rem", fontWeight: "600" }}>Filtered Leads Listing</h3>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
              Showing {filteredLeads.length} of {leads.length} leads
            </span>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Business Name</th>
                  <th>Service</th>
                  <th>City</th>
                  <th>Rating</th>
                  <th>Created Date</th>
                  <th>Status</th>
                  <th style={{ textAlign: "right" }}>Contract Value</th>
                </tr>
              </thead>
              <tbody>
                {filteredLeads.length === 0 ? (
                  <tr>
                    <td colSpan="7" style={{ textAlign: "center", color: "var(--text-muted)", padding: "40px" }}>
                      No matching leads found. Adjust filter controls.
                    </td>
                  </tr>
                ) : (
                  filteredLeads.map((lead) => (
                    <tr key={lead.id}>
                      <td style={{ fontWeight: "500", color: "var(--text-primary)" }}>{lead.name}</td>
                      <td>{lead.service}</td>
                      <td>{getCity(lead.address)}</td>
                      <td style={{ color: "var(--accent-blue)", fontWeight: "500" }}>
                        {lead.rating !== null ? `${lead.rating} ★` : "—"}
                      </td>
                      <td>{lead.date_created || "—"}</td>
                      <td>
                        <span className={`status-badge status-${(lead.status || "lead").toLowerCase()}`}>
                          {lead.status || "Lead"}
                        </span>
                      </td>
                      <td style={{ textAlign: "right", fontWeight: "600" }}>
                        {lead.revenue > 0 ? `$${lead.revenue.toLocaleString()}` : "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Create Lead Modal */}
        {isModalOpen && (
          <div className="modal-overlay" onClick={handleCloseModal}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Create New Lead</h2>
                <button className="modal-close-btn" onClick={handleCloseModal} aria-label="Close modal">
                  &times;
                </button>
              </div>

              {formSubmitError && (
                <div style={{
                  background: "rgba(239, 68, 68, 0.1)",
                  border: "1px solid rgba(239, 68, 68, 0.2)",
                  borderRadius: "8px",
                  padding: "10px 14px",
                  color: "#ef4444",
                  fontSize: "0.85rem",
                  marginBottom: "16px"
                }}>
                  {formSubmitError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="modal-form">
                {/* Business Name */}
                <div className="modal-form-group">
                  <label htmlFor="businessName">Business Name *</label>
                  <input
                    id="businessName"
                    type="text"
                    required
                    placeholder="e.g. Acme Corporation"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                </div>

                {/* Service Category */}
                <div className="modal-form-group">
                  <label htmlFor="serviceCategory">Service Category</label>
                  <select
                    id="serviceCategory"
                    value={formService}
                    onChange={(e) => setFormService(e.target.value)}
                  >
                    <option value="Plumbing">Plumbing</option>
                    <option value="Plumbers">Plumbers</option>
                    <option value="Electricians">Electricians</option>
                    <option value="HVAC">HVAC</option>
                    <option value="Roofers">Roofers</option>
                    <option value="Coffee Shops">Coffee Shops</option>
                    <option value="Korean Restaurants">Korean Restaurants</option>
                    <option value="Japanese Restaurants">Japanese Restaurants</option>
                  </select>
                </div>

                {/* Address / Location */}
                <div className="modal-form-group">
                  <label htmlFor="addressLocation">Address / Location</label>
                  <input
                    id="addressLocation"
                    type="text"
                    placeholder="e.g. Indiranagar, Bengaluru"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                  />
                </div>

                {/* Deal Value */}
                <div className="modal-form-group">
                  <label htmlFor="dealValue">Deal Value ($) *</label>
                  <input
                    id="dealValue"
                    type="number"
                    required
                    min="0"
                    placeholder="e.g. 15000"
                    value={formRevenue}
                    onChange={(e) => setFormRevenue(e.target.value)}
                  />
                </div>

                {/* Rating */}
                <div className="modal-form-group">
                  <label htmlFor="googleRating">Rating (0.0 to 5.0)</label>
                  <input
                    id="googleRating"
                    type="number"
                    step="0.1"
                    min="0"
                    max="5"
                    placeholder="4.0"
                    value={formRating}
                    onChange={(e) => setFormRating(e.target.value)}
                  />
                </div>

                {/* Pipeline Status */}
                <div className="modal-form-group">
                  <label htmlFor="pipelineStatus">Pipeline Status</label>
                  <select
                    id="pipelineStatus"
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value)}
                  >
                    <option value="Lead">Lead</option>
                    <option value="Won">Contract Won</option>
                    <option value="Lost">Lost</option>
                  </select>
                </div>

                {/* Actions */}
                <div className="modal-form-actions">
                  <button
                    type="button"
                    className="btn-cancel"
                    onClick={handleCloseModal}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-create-lead"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Creating..." : "Create Lead"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
