import DigitalTwinVisualizer from "./DigitalTwinVisualizer";
import React, { useState, useEffect } from "react";
import vibraLogo from "./assets/vibra-logo.png";
import "./App.css";

const App = () => {
  const [data, setData] = useState([]);
  const [filteredData, setFilteredData] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [avgRT60, setAvgRT60] = useState(0);


  // 🔢 Compute average RT60
  useEffect(() => {
    if (filteredData.length > 0) {
      const rtValues = filteredData
        .map((row) => parseFloat(row[2]))
        .filter((val) => !isNaN(val));

      const avg =
        rtValues.length > 0
          ? rtValues.reduce((sum, val) => sum + val, 0) / rtValues.length
          : 0;

      setAvgRT60(avg.toFixed(2));
    } else {
      setAvgRT60(0);
    }
  }, [filteredData]);

  // ☁️ Import from Google Sheets
  const handleImportCloud = async () => {
    try {
      const response = await fetch(
        "https://docs.google.com/spreadsheets/d/e/2PACX-1vSbMoZ49-UUIX90EMMcXGSYTOTdiMTSKrPAx9SPdpT-TPfbhn2TU_I4Qij947VVGeZBLpkB9O3uGiJy/pub?output=csv"
      );
      const text = await response.text();
      const rows = text.trim().split("\n").map((row) => row.split(","));
      const body = rows.slice(1).map((r) => [r[1], r[3], r[2], r[4], r[0]]); // Added r[4] = layer
      setData(body);
      setFilteredData(body);
      setIsDeployed(false);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  // 📁 Import Local CSV
  const handleImportLocal = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target.result;
      const rows = text.trim().split("\n").map((r) => r.split(","));
      const body = rows.slice(1).map((r) => [r[0], r[1], r[2], r[3], r[4]]); // Added r[4] = layer
      setData(body);
      setFilteredData(body);
      setIsDeployed(false);
    };
    reader.readAsText(file);
  };

  // 🔍 Search
  const handleSearch = () => {
    const lower = searchTerm.toLowerCase();
    const result = data.filter((row) =>
      row.some((cell) => cell.toLowerCase().includes(lower))
    );
    setFilteredData(result);
  };

  // 🔽 Sort/Filter
  const handleSortFilter = (value) => {
    let updated = [...data];
    switch (value) {
      case "angle-asc":
        updated.sort((a, b) => parseFloat(a[0]) - parseFloat(b[0]));
        break;
      case "angle-desc":
        updated.sort((a, b) => parseFloat(b[0]) - parseFloat(a[0]));
        break;
      case "ultrasonic-asc":
        updated.sort((a, b) => parseFloat(a[1]) - parseFloat(b[1]));
        break;
      case "ultrasonic-desc":
        updated.sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]));
        break;
      case "rt60-asc":
        updated.sort((a, b) => parseFloat(a[2]) - parseFloat(b[2]));
        break;
      case "rt60-desc":
        updated.sort((a, b) => parseFloat(b[2]) - parseFloat(a[2]));
        break;
      case "hotspot":
        updated = data.filter((row) =>
          row[3].toLowerCase().includes("hot spot")
        );
        break;
      case "deadspot":
        updated = data.filter((row) =>
          row[3].toLowerCase().includes("dead spot")
        );
        break;
      default:
        updated = data;
        break;
    }
    setFilteredData(updated);
  };

  // 🚀 Send processed data for 3D visualization
  const [isDeployed, setIsDeployed] = useState(false);

  const handleDeploy = () => {
    if (filteredData.length === 0) {
      alert("No data to deploy!");
      return;
    }
    setIsDeployed(true);
  };


  // 📤 Export CSV
  const handleExportCSV = () => {
    if (filteredData.length === 0) return alert("No data to export.");

    const headers = ["Angle", "Ultrasonic Value", "RT60", "Classification", "Layer"];
    const csvContent = [
      headers.join(","),
      ...filteredData.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "vibra_data.csv";
    link.click();
  };

  // 🔄 Reset
  const handleResetTable = () => {
    setData([]);
    setFilteredData([]);
    setIsDeployed(false);
    setAvgRT60(0);
  };

  return (
    <div className="app-container">
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-left">
          <img src={vibraLogo} alt="Vibra Logo" className="logo" />
          <h1 className="app-title">VIBRA</h1>
        </div>
        <div className="navbar-links">
          <a href="#about">
            About Us
            <div className="tooltip">
              <strong>Our Team</strong><br />
              Espelimbergo<br />
              Espiritu<br />
              Mendoza<br />
              Quibral<br />
              Santos
            </div>
          </a>
          <a href="#contact">
            Contact Us
            <div className="tooltip">
              <strong>Get in Touch</strong><br />
              📧 vibra.team@email.com<br />
              📍 Manila, Philippines<br />
              💬 Message us on social media!
            </div>
          </a>
        </div>
      </nav>

      {/* Layout */}
      <main className="main-content">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="card">
            <h2>Raw Parameters</h2>

            <div className="controls">
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <button onClick={handleSearch}>Enter</button>

              <select
                onChange={(e) => handleSortFilter(e.target.value)}
                defaultValue=""
              >
                <option value="">Sort / Filter...</option>
                <option value="angle-asc">Angle ↑</option>
                <option value="angle-desc">Angle ↓</option>
                <option value="ultrasonic-asc">Ultrasonic Value ↑</option>
                <option value="ultrasonic-desc">Ultrasonic Value ↓</option>
                <option value="rt60-asc">RT60 ↑</option>
                <option value="rt60-desc">RT60 ↓</option>
                <option value="hotspot">Hot Spot</option>
                <option value="deadspot">Dead Spot</option>
              </select>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Angle</th>
                    <th>Ultrasonic Value</th>
                    <th>RT60</th>
                    <th>Classification</th>
                    <th>Layer</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredData.length > 0 ? (
                    filteredData.map((row, index) => (
                      <tr key={index}>
                        <td>{row[0]}</td> {/* Angle */}
                        <td>{row[1]}</td> {/* Distance */}
                        <td>{row[2]}</td> {/* RT60 */}
                        <td>{row[3]}</td> {/* Classification */}
                        <td>{row[4]}</td> {/* Layer */}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5">No data loaded</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="button-group">
              <button onClick={handleDeploy}>Deploy</button>  {/* 🧩 NEW */}
              <button onClick={handleResetTable}>Reset Table</button>
              <button onClick={() => document.getElementById("fileInput").click()}>
                Import Local
              </button>
              <input
                id="fileInput"
                type="file"
                accept=".csv"
                style={{ display: "none" }}
                onChange={handleImportLocal}
              />
              <button onClick={handleImportCloud}>Import Cloud</button>
              <button onClick={handleExportCSV}>Export CSV</button>
            </div>
          </div>  

          {/* RT60 Average */}
          <div className="card">
            <h2>RT60 Room Value</h2>
            <p className="highlight">{avgRT60}s</p>
          </div>

          {/* Recommendations */}
          <div className="card recommendations">
            <h2>Recommendations</h2>
            <p>Drag and drop room treatment items to improve acoustic quality.</p>
            <div className="recommend-grid">
              <div>Acoustic Panel</div>
              <div>Bass Trap</div>
              <div>Diffuser</div>
              <div>Carpet</div>
            </div>
          </div>
        </aside>

        {/* 🧩 3D Visualization (Three.js Version) */}
        <section className="display-area">
          {!isDeployed ? (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "linear-gradient(145deg, #2b2b2b, #1a1a1a)",
                border: "2px dashed #555",
                borderRadius: "12px",
                color: "#aaa",
                fontSize: "1.2rem",
              }}
            >
              <div
                style={{
                  width: "150px",
                  height: "150px",
                  background: "#333",
                  border: "2px solid #555",
                  borderRadius: "8px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#bbb",
                }}
              >
                3D Placeholder
              </div>
            </div>
          ) : (
          <DigitalTwinVisualizer
            data={filteredData.map((row) => ({
              angle: parseFloat(row[0]),         // angle
              distance: parseFloat(row[1]),      // ultrasonic distance
              rt60: parseFloat(row[2]),          // RT60
              classification: row[3],            // classification (hotspot/deadspot)
              layer: parseFloat(row[4]) || 0,    // layer
            }))}
          />
          )}
        </section>
      </main>
    </div>
  );
};

export default App;
