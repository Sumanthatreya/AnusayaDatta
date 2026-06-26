import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAdminDashboard, logout, updateRoomPrice, updateRoomPriceById } from "../services/api";

function AdminDashboard({ user, onLogout }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("rooms");
  
  // Price editing state
  const [newPrice, setNewPrice] = useState("");
  const [priceUpdateStatus, setPriceUpdateStatus] = useState(null);
  const [updatingPrice, setUpdatingPrice] = useState(false);
  // Per-room inline price editing
  const [editingRoomId, setEditingRoomId] = useState(null);
  const [editingRoomPrice, setEditingRoomPrice] = useState("");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await getAdminDashboard();
      setData(response);
    } catch (err) {
      setError("Failed to load dashboard data");
      if (err.response?.status === 401) {
        onLogout();
        navigate("/login");
      }
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error("Logout error:", err);
    }
    onLogout();
    navigate("/");
  };

  const handleRefresh = () => {
    setLoading(true);
    fetchDashboardData();
  };

  const handlePriceUpdate = async (e) => {
    e.preventDefault();
    if (!newPrice || isNaN(newPrice) || parseFloat(newPrice) <= 0) {
      setPriceUpdateStatus({ type: "error", message: "Please enter a valid price" });
      return;
    }

    setUpdatingPrice(true);
    setPriceUpdateStatus(null);

    try {
      const response = await updateRoomPrice(parseFloat(newPrice));
      if (response.success) {
        setPriceUpdateStatus({ type: "success", message: response.message });
        setNewPrice("");
        fetchDashboardData();
      }
    } catch (err) {
      const message = err.response?.data?.message || "Failed to update price";
      setPriceUpdateStatus({ type: "error", message });
    }
    setUpdatingPrice(false);
  };

  const handleRoomPriceEdit = (room) => {
    setEditingRoomId(room.id);
    setEditingRoomPrice(String(room.price_per_night));
  };

  const handleRoomPriceSave = async (roomId) => {
    if (!editingRoomPrice || isNaN(editingRoomPrice) || parseFloat(editingRoomPrice) <= 0) return;
    try {
      await updateRoomPriceById(roomId, parseFloat(editingRoomPrice));
      setEditingRoomId(null);
      setEditingRoomPrice("");
      fetchDashboardData();
    } catch (err) {
      alert("Failed to update room price");
    }
  };

  if (loading) {
    return (
      <main className="main-content admin-content">
        <div className="container">
          <p className="loading">Loading dashboard...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-content admin-content">
        <div className="container">
          <p className="error-message">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="main-content admin-content">
      {/* Admin Header */}
      <section className="admin-header">
        <div className="container admin-header-content">
          <div>
            <h1>Admin Dashboard</h1>
            <p>Welcome, {user?.username}</p>
          </div>
          <div className="admin-actions">
            <button onClick={handleRefresh} className="btn-secondary">
              Refresh
            </button>
            <button onClick={handleLogout} className="btn-danger">
              Logout
            </button>
          </div>
        </div>
      </section>

      {/* Summary Stats */}
      <section className="admin-stats">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-icon">🏨</span>
              <div className="stat-info">
                <h3>{data?.summary?.total_rooms || 0}</h3>
                <p>Total Rooms</p>
              </div>
            </div>
            <div className="stat-card available">
              <span className="stat-icon">✅</span>
              <div className="stat-info">
                <h3>{data?.summary?.available_today || 0}</h3>
                <p>Available Today</p>
              </div>
            </div>
            <div className="stat-card occupied">
              <span className="stat-icon">🛏️</span>
              <div className="stat-info">
                <h3>{data?.summary?.occupied_today || 0}</h3>
                <p>Occupied Today</p>
              </div>
            </div>
            <div className="stat-card bookings">
              <span className="stat-icon">📋</span>
              <div className="stat-info">
                <h3>{data?.summary?.total_active_bookings || 0}</h3>
                <p>Active Bookings</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <section className="admin-tabs">
        <div className="container">
          <div className="tab-buttons">
            <button
              className={`tab-btn ${activeTab === "rooms" ? "active" : ""}`}
              onClick={() => setActiveTab("rooms")}
            >
              Room Status
            </button>
            <button
              className={`tab-btn ${activeTab === "bookings" ? "active" : ""}`}
              onClick={() => setActiveTab("bookings")}
            >
              All Bookings
            </button>
            <button
              className={`tab-btn ${activeTab === "settings" ? "active" : ""}`}
              onClick={() => setActiveTab("settings")}
            >
              ⚙️ Settings
            </button>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="admin-content-section">
        <div className="container">
          {activeTab === "rooms" && (
            <div className="rooms-table-container">
              <h2>Room Availability Status</h2>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Room #</th>
                    <th>Type</th>
                    <th>Beds</th>
                    <th>Price/Night</th>
                    <th>Status</th>
                    <th>Current Guest</th>
                    <th>Check-out</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.rooms?.map((room) => (
                    <tr key={room.id} className={room.status === "occupied" ? "row-occupied" : "row-available"}>
                      <td><strong>{room.room_number}</strong></td>
                      <td><span className={`badge badge-${room.room_type}`}>{room.room_type_label || room.room_type}</span></td>
                      <td>{room.bed_config_label || room.bed_config}</td>
                      <td>
                        {editingRoomId === room.id ? (
                          <span style={{display:"flex",gap:"4px",alignItems:"center"}}>
                            <input
                              type="number"
                              value={editingRoomPrice}
                              onChange={(e) => setEditingRoomPrice(e.target.value)}
                              style={{width:"80px",padding:"2px 4px"}}
                              min="1"
                            />
                            <button onClick={() => handleRoomPriceSave(room.id)} className="btn-sm btn-success">✓</button>
                            <button onClick={() => setEditingRoomId(null)} className="btn-sm btn-danger">✕</button>
                          </span>
                        ) : (
                          <span style={{cursor:"pointer"}} onClick={() => handleRoomPriceEdit(room)} title="Click to edit">
                            ₹{room.price_per_night} ✏️
                          </span>
                        )}
                      </td>
                      <td>
                        <span className={`status-badge ${room.status}`}>
                          {room.status === "occupied" ? "Occupied" : "Available"}
                        </span>
                      </td>
                      <td>{room.current_guest || "-"}</td>
                      <td>{room.current_booking?.check_out || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === "bookings" && (
            <div className="bookings-table-container">
              <h2>All Active Bookings</h2>
              {data?.bookings?.length === 0 ? (
                <p className="no-data">No active bookings</p>
              ) : (
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Room</th>
                      <th>Guest</th>
                      <th>Contact</th>
                      <th>Check-in</th>
                      <th>Check-out</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data?.bookings?.map((booking) => (
                      <tr key={booking.id}>
                        <td>#{booking.id}</td>
                        <td>{booking.room_number}</td>
                        <td><strong>{booking.guest_name}</strong></td>
                        <td>
                          <div>{booking.guest_email}</div>
                          <div className="small-text">{booking.guest_phone}</div>
                        </td>
                        <td>{booking.check_in}</td>
                        <td>{booking.check_out}</td>
                        <td>₹{booking.total_amount}</td>
                        <td>
                          <span className={`status-badge ${booking.status}`}>
                            {booking.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === "settings" && (
            <div className="settings-container">
              <h2>Hotel Settings</h2>
              
              <div className="settings-card">
                <h3>💰 Bulk Pricing Update</h3>
                <p className="settings-note">Update price for all rooms at once, or click ✏️ on any room in the Room Status tab to edit individually.</p>
                
                <form onSubmit={handlePriceUpdate} className="price-form">
                  <div className="form-group">
                    <label htmlFor="newPrice">New Price for All Rooms (₹)</label>
                    <input
                      type="number"
                      id="newPrice"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      placeholder="Enter new price"
                      min="1"
                      step="1"
                    />
                  </div>
                  
                  {priceUpdateStatus && (
                    <div className={`alert ${priceUpdateStatus.type}`}>
                      {priceUpdateStatus.message}
                    </div>
                  )}
                  
                  <button 
                    type="submit" 
                    className="btn-primary"
                    disabled={updatingPrice}
                  >
                    {updatingPrice ? "Updating..." : "Update Price for All Rooms"}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

export default AdminDashboard;
