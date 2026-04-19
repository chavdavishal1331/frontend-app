import React, { useState, useEffect } from "react";
import axios from "axios";
import "../css/adminpanel.css";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { FaBars } from "react-icons/fa";

function Adminpanel() {

const API_URL = process.env.REACT_APP_API_URL;

  const [active, setActive] = useState("total");
  const [data, setData] = useState([]);
  const [dateData, setDateData] = useState([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [page, setPage] = useState(1);

  // ================= NEW STATE =================
  const [timeStatus, setTimeStatus] = useState("");
  // ============================================

  useEffect(() => {
    fetchData();

    const interval = setInterval(() => {
      fetchData();
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    const res = await axios.get(`${API_URL}/api/attendance`);
    setData(res.data);
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);

    const filtered = data.filter((d) => {
      const dbDate = new Date(d.date).toISOString().split("T")[0];
      return dbDate === date;
    });

    setDateData(filtered);
  };

  // ================= NEW SAFE STATUS =================
  const normalizeStatus = (status) => {
    const val = Number(status);
    return val === 1 ? 1 : 0;
  };
  // ==================================================

  const totalCountByMonth = () => {
    const counts = {};

    data.forEach((d) => {

      // NEW SAFE CHECK
      if (normalizeStatus(d.status) === 1) {

        const month = new Date(d.date).getMonth() + 1;

        if (page === 1 && (month < 1 || month > 6)) return;
        if (page === 2 && (month < 7 || month > 12)) return;

        if (!counts[d.userId]) {
          counts[d.userId] = {
            id: d.userId,
            name: d.name,
            total: 0,
          };
        }

        counts[d.userId].total += 1;
      }
    });

    return Object.values(counts).sort((a, b) => b.total - a.total);
  };

  const deleteRecord = async (id) => {
    await axios.delete(`${API_URL}/api/attendance/${id}`);
    fetchData();
  };

  const downloadPDF = () => {
    if (!selectedDate) {
      alert("Please select date");
      return;
    }

    const doc = new jsPDF();

    doc.text("Attendance Report", 14, 15);
    doc.text("Date: " + selectedDate, 14, 25);

    const tableColumn = ["ID", "Name", "Time", "Status"];
    const tableRows = [];

    dateData.forEach((d) => {
      tableRows.push([
        d.userId,
        d.name,
        d.time,
        normalizeStatus(d.status) // NEW FIX
      ]);
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
    });

    doc.save("Attendance_" + selectedDate + ".pdf");
  };

  return (
    <div className="admin-container">

      <div className="admin-header">
        <button className="menu-btn" onClick={() => setMenuOpen(!menuOpen)}>
          <FaBars />
        </button>
        <h2>Admin Panel</h2>
        <button onClick={() => (window.location.href = "/")}>
          Logout
        </button>
      </div>

      <div className="admin-body">

        <div className={`admin-left ${menuOpen ? "open" : ""}`}>
          <button onClick={() => { setActive("total"); setMenuOpen(false); }}>Total</button>
          <button onClick={() => { setActive("date"); setMenuOpen(false); }}>Date</button>
          <button onClick={() => { setActive("all"); setMenuOpen(false); }}>All</button>
        </div>

        <div className="admin-right">

          {active === "total" && (
            <div>
              <h2>Total Attendance</h2>

              <h3>{page === 1 ? "Month 1 to 6" : "Month 7 to 12"}</h3>

              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Total</th>
                  </tr>
                </thead>

                <tbody>
                  {totalCountByMonth().map((d, i) => (
                    <tr key={i} className={i === 0 ? "top-student" : ""}>
                      <td>{d.id}</td>
                      <td>{d.name}</td>
                      <td>{d.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div style={{ marginTop: "20px" }}>
                <button onClick={() => setPage(page === 1 ? 2 : 1)}>
                  Toggle Page
                </button>
              </div>
            </div>
          )}

          {active === "date" && (
            <div>
              <h2>Select Date</h2>

              <input type="date" onChange={(e) => handleDateChange(e.target.value)} />

              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Time</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {dateData.map((d, i) => (
                    <tr key={i}>
                      <td>{d.userId}</td>
                      <td>{d.name}</td>
                      <td>{d.time}</td>
                      <td>{normalizeStatus(d.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {active === "all" && (
            <div>
              <h2>All Attendance</h2>

              <input type="date" onChange={(e) => handleDateChange(e.target.value)} />

              {selectedDate && (
                <>
                  <button onClick={downloadPDF}>Download PDF</button>

                  <table>
                    <thead>
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Time</th>
                        <th>Status</th>
                        <th>Delete</th>
                      </tr>
                    </thead>

                    <tbody>
                      {dateData.map((d) => (
                        <tr key={d._id}>
                          <td>{d.userId}</td>
                          <td>{d.name}</td>
                          <td>{d.time}</td>
                          <td>{normalizeStatus(d.status)}</td>
                          <td>
                            <button onClick={() => deleteRecord(d._id)}>
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default Adminpanel;