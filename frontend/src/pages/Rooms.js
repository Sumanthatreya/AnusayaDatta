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

  // Room cards configuration - 4 main room types
  // Executive Family has variants based on capacity (shown dynamically from API)
  const ROOM_CARDS = [
    {
      type: 'executive',
      label: 'Executive Room',
      icon: '💼',
      capacity: 4,
      defaultPrice: 4000,
      desc: 'Spacious Executive room with premium amenities, AC, WiFi & TV.',
      img: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80',
    },
    {
      type: 'suite',
      label: 'Suite Room',
      icon: '👑',
      capacity: 2,
      defaultPrice: 3500,
      desc: 'Premium suite room with luxurious furnishings, AC, attached bath, WiFi & TV.',
      img: 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80',
    },
    {
      type: 'classic',
      label: 'Classic Room',
      icon: '🏨',
      capacity: 2,
      defaultPrice: 2500,
      desc: 'Comfortable Classic room with AC, attached bathroom, WiFi & TV.',
      img: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&q=80',
    },
  ];

  // Executive Family variants (rendered separately with different capacities)
  const EXEC_FAMILY_BASE = {
    type: 'executive_family',
    icon: '👨‍👩‍👧‍👦',
    desc: 'Executive Family room ideal for families, AC, WiFi & TV.',
    img: 'https://images.unsplash.com/photo-1631049552057-403cdb8f0658?w=600&q=80',
  };

  // Get room data from API response
  const getRoomType = (type, capacity = null) => {
    if (!availability?.room_types) return null;
    if (capacity) {
      return availability.room_types.find((r) => r.room_type === type && r.capacity === capacity);
    }
    return availability.room_types.find((r) => r.room_type === type);
  };

  // Get all Executive Family variants from API
  const getExecFamilyVariants = () => {
    if (!availability?.room_types) return [];
    return availability.room_types.filter((r) => r.room_type === 'executive_family');
  };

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

  const execFamilyVariants = getExecFamilyVariants();

  return (
    <main className="main-content">
      <section className="page-header">
        <h1>Our Rooms</h1>
        <p>Choose from our 4 room types — all AC with attached bathroom, WiFi & TV</p>
      </section>

      <section className="rooms-section">
        <div className="container">
          <div className="room-type-grid">
            {/* Standard Room Cards */}
            {ROOM_CARDS.map((card) => {
              const r = getRoomType(card.type);
              return (
                <div className="room-card" key={card.type}>
                  <img src={card.img} alt={card.label} />
                  <div className="room-card-body">
                    <h3>{card.icon} {card.label}</h3>
                    <div className="room-meta">
                      <span className="capacity-badge">👥 {r?.capacity || card.capacity} Guests</span>
                    </div>
                    <p>{card.desc}</p>
                    <div className="room-price">
                      <span className="price">₹{r?.price_per_night || card.defaultPrice}</span>
                      <span className="per-night">/ night</span>
                    </div>
                    <div className="availability-status">
                      {r?.available > 0
                        ? <span className="available">✅ {r.available} room(s) available</span>
                        : <span className="unavailable">❌ No rooms available</span>}
                    </div>
                    <Link to={`/booking?type=${card.type}`} className="btn-book-room">Book Now</Link>
                  </div>
                </div>
              );
            })}

            {/* Executive Family Room Variants */}
            {execFamilyVariants.map((variant) => (
              <div className="room-card executive-family-variant" key={`executive_family_${variant.capacity}`}>
                <img src={EXEC_FAMILY_BASE.img} alt={`Executive Family ${variant.capacity} Guests`} />
                <div className="room-card-body">
                  <h3>{EXEC_FAMILY_BASE.icon} Executive Family Room</h3>
                  <div className="room-meta">
                    <span className="capacity-badge highlight">👥 {variant.capacity} Guests</span>
                  </div>
                  <p>{EXEC_FAMILY_BASE.desc}</p>
                  <div className="room-price">
                    <span className="price">₹{variant.price_per_night}</span>
                    <span className="per-night">/ night</span>
                  </div>
                  <div className="availability-status">
                    {variant.available > 0
                      ? <span className="available">✅ {variant.available} room(s) available</span>
                      : <span className="unavailable">❌ No rooms available</span>}
                  </div>
                  <Link to={`/booking?type=executive_family&capacity=${variant.capacity}`} className="btn-book-room">Book Now</Link>
                </div>
              </div>
            ))}
          </div>

          {/* Info Cards */}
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