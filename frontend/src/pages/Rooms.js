import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getAvailability } from "../services/api";

function Rooms() {
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchAvailability = async () => {
      try {
        const data = await getAvailability();
        setAvailability(data);
      } catch (err) {
        setError("Failed to load rooms. Make sure backend is running.");
      }
      setLoading(false);
    };
    fetchAvailability();
  }, []);

  if (loading) {
    return (
      <main className="main-content">
        <section className="page-header">
          <h1>Our Rooms</h1>
        </section>
        <div className="container">
          <p className="loading">Loading rooms...</p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="main-content">
        <section className="page-header">
          <h1>Our Rooms</h1>
        </section>
        <div className="container">
          <p className="error-message">{error}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="main-content">
      <section className="page-header">
        <h1>Our Rooms</h1>
        <p>Experience comfort and luxury in our well-appointed AC rooms</p>
      </section>

      <section className="rooms-section">
        <div className="container">
          {/* Single Room Type Display */}
          <div className="room-showcase">
            <div className="room-showcase-image">
              <img 
                src="https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80" 
                alt="AC Room"
              />
            </div>
            <div className="room-showcase-details">
              <h2>AC Room</h2>
              <p className="room-description">
                Our comfortable AC rooms are designed for your relaxation. Each room features 
                modern amenities including air conditioning, attached bathroom, free WiFi, 
                and cable TV. Perfect for both leisure and business travelers.
              </p>
              
              <div className="room-amenities">
                <h4>Room Amenities</h4>
                <ul>
                  <li>✓ Air Conditioning</li>
                  <li>✓ Attached Bathroom</li>
                  <li>✓ Free WiFi</li>
                  <li>✓ LED TV with Cable</li>
                  <li>✓ 24/7 Room Service</li>
                  <li>✓ Daily Housekeeping</li>
                  <li>✓ Hot Water</li>
                  <li>✓ Complimentary Toiletries</li>
                  <li>✓ Restaurant</li>
                </ul>
              </div>

              <div className="room-pricing">
                <div className="price-tag">
                  <span className="price">₹{availability?.price_per_night || 2000}</span>
                  <span className="per-night">/ night</span>
                </div>
                <div className="availability-status">
                  {availability && availability.available_rooms > 0 ? (
                    <>
                      <span className="available">✅ Rooms Available</span>
                      {availability.available_rooms <= 3 && (
                        <span className="book-fast">🔥 Book Fast! Only few rooms left</span>
                      )}
                    </>
                  ) : (
                    <span className="unavailable">❌ No rooms available today</span>
                  )}
                </div>
              </div>

              <Link to="/booking" className="btn-book-room btn-large">
                Book Now
              </Link>
            </div>
          </div>

          {/* Additional Info Cards */}
          <div className="room-info-cards">
            <div className="info-card">
              <h3>🕐 Check-in / Check-out</h3>
              <p><strong>Check-in:</strong> 12:00 PM</p>
              <p><strong>Check-out:</strong> 11:00 AM</p>
              <p>Early check-in and late check-out subject to availability.</p>
            </div>
            <div className="info-card">
              <h3>📋 Policies</h3>
              <p>• Valid ID proof required at check-in</p>
              <p>• No pets allowed</p>
              <p>• Non-smoking rooms</p>
              <p>• Cancellation within 24 hours</p>
            </div>
            <div className="info-card">
              <h3>🎁 Complimentary</h3>
              <p>• Welcome drink on arrival</p>
              <p>• Breakfast included</p>
              <p>• Newspaper</p>
              <p>• Parking space</p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Rooms;