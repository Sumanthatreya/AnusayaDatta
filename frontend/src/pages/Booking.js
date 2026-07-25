import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { getAvailability, createBookingOrder, verifyPayment, reportPaymentFailure } from "../services/api";

function Booking() {
  const navigate = useNavigate();
  const location = useLocation();

  // Read room type and capacity from URL (e.g., /booking?type=executive_family&capacity=5)
  const queryParams = new URLSearchParams(location.search);
  const preselectedType = queryParams.get('type') || '';
  const preselectedCapacity = queryParams.get('capacity') ? parseInt(queryParams.get('capacity')) : null;

  // State
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [bookingResult, setBookingResult] = useState(null);

  // Build initial room selection key for Executive Family variants
  const getInitialRoomSelection = () => {
    if (preselectedType === 'executive_family' && preselectedCapacity) {
      return `executive_family_${preselectedCapacity}`;
    }
    return preselectedType;
  };

  const [formData, setFormData] = useState({
    guest_name: "",
    guest_email: "",
    guest_phone: "",
    check_in: "",
    check_out: "",
    room_selection: getInitialRoomSelection(),
  });

  // Parse room selection to get room_type and capacity
  const parseRoomSelection = (selection) => {
    if (selection.startsWith('executive_family_')) {
      const capacity = parseInt(selection.replace('executive_family_', ''));
      return { room_type: 'executive_family', capacity };
    }
    return { room_type: selection, capacity: null };
  };

  // Get selected room info from availability data
  const getSelectedRoomInfo = () => {
    if (!availability?.room_types || !formData.room_selection) return null;
    const { room_type, capacity } = parseRoomSelection(formData.room_selection);
    
    if (capacity) {
      return availability.room_types.find(
        (r) => r.room_type === room_type && r.capacity === capacity
      );
    }
    return availability.room_types.find((r) => r.room_type === room_type);
  };

  const selectedRoomInfo = getSelectedRoomInfo();

  // Fetch availability on load, and re-fetch whenever the selected
  // check-in/check-out dates change so room counts reflect existing bookings
  // for the exact stay window.
  useEffect(() => {
    const { check_in, check_out } = formData;
    const hasValidRange =
      check_in && check_out && new Date(check_out) > new Date(check_in);

    const fetchAvailability = async () => {
      try {
        const data = hasValidRange
          ? await getAvailability(check_in, check_out)
          : await getAvailability();
        setAvailability(data);
      } catch (err) {
        console.error("Error fetching availability:", err);
      }
      setLoading(false);
    };
    fetchAvailability();
  }, [formData.check_in, formData.check_out]);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (error) setError(null);
  };

  // Calculate total price
  const calculateTotal = () => {
    if (!formData.check_in || !formData.check_out) return null;
    const price = selectedRoomInfo?.price_per_night || 2000;
    const checkIn = new Date(formData.check_in);
    const checkOut = new Date(formData.check_out);
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    if (nights <= 0) return null;
    return { nights, pricePerNight: price, total: nights * price };
  };

  // Handle form submit - Create order and open Razorpay checkout
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);
    setBookingResult(null);

    if (new Date(formData.check_out) <= new Date(formData.check_in)) {
      setError("Check-out date must be after check-in date");
      setSubmitting(false);
      return;
    }

    // Parse room selection to get room_type and capacity
    const { room_type, capacity } = parseRoomSelection(formData.room_selection);

    try {
      // Create booking order with room_type and capacity
      const bookingData = {
        guest_name: formData.guest_name,
        guest_email: formData.guest_email,
        guest_phone: formData.guest_phone,
        check_in: formData.check_in,
        check_out: formData.check_out,
        room_type: room_type,
        capacity: capacity,
      };
      
      const orderResponse = await createBookingOrder(bookingData);
      
      if (!orderResponse.success) {
        setError(orderResponse.message || "Failed to create order");
        setSubmitting(false);
        return;
      }

      // Open Razorpay checkout
      const options = {
        key: orderResponse.key_id,
        amount: orderResponse.amount,
        currency: orderResponse.currency,
        name: "Anusaya Datta",
        description: `AC Room - ${orderResponse.booking_details.nights} night(s)`,
        order_id: orderResponse.order_id,
        prefill: orderResponse.prefill,
        theme: {
          color: "#c9a227"
        },
        handler: async function (response) {
          // Payment successful - verify on backend
          try {
            const verifyResponse = await verifyPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              booking_id: orderResponse.booking_id
            });

            if (verifyResponse.success) {
              setSuccess("🎉 Payment successful! Booking confirmed!");
              setBookingResult(verifyResponse.booking);
              
              // Clear form
              setFormData({
                guest_name: "",
                guest_email: "",
                guest_phone: "",
                check_in: "",
                check_out: "",
                room_selection: "",
              });
            } else {
              setError(verifyResponse.message || "Payment verification failed");
            }
          } catch (err) {
            setError("Payment verification failed. Please contact support.");
          }
          setSubmitting(false);
        },
        modal: {
          ondismiss: function () {
            setSubmitting(false);
            setError("Payment cancelled. Your booking was not confirmed.");
            // Report payment cancellation
            reportPaymentFailure({
              booking_id: orderResponse.booking_id,
              razorpay_order_id: orderResponse.order_id,
              error_message: "Payment cancelled by user"
            });
          }
        }
      };

      const razorpay = new window.Razorpay(options);
      
      razorpay.on('payment.failed', function (response) {
        setError(`Payment failed: ${response.error.description}`);
        setSubmitting(false);
        // Report payment failure
        reportPaymentFailure({
          booking_id: orderResponse.booking_id,
          razorpay_order_id: orderResponse.order_id,
          error_message: response.error.description
        });
      });

      razorpay.open();

    } catch (err) {
      const errorMessage = err.response?.data?.message || "Booking failed. Please try again.";
      setError(errorMessage);
      setSubmitting(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];
  const pricePreview = calculateTotal();

  return (
    <main className="main-content">
      <section className="page-header">
        <h1>Book a Room</h1>
        <p>Select your preferred room type and bed count, and we'll assign an available room</p>
      </section>

      <section className="booking-section">
        <div className="container">
          <div className="booking-grid">
            {/* Booking Form */}
            <div className="booking-form-container">
              <h2>Reservation Details</h2>

              {/* Error Alert */}
              {error && <div className="alert error">{error}</div>}

              {/* Success Alert */}
              {success && bookingResult && (
                <div className="alert success">
                  <h3>{success}</h3>
                  <div className="booking-confirmation">
                    <p><strong>Room Assigned:</strong> Room {bookingResult.room_number}</p>
                    <p><strong>Check-in:</strong> {bookingResult.check_in}</p>
                    <p><strong>Check-out:</strong> {bookingResult.check_out}</p>
                    <p><strong>Total Paid:</strong> ₹{bookingResult.total_amount}</p>
                    {bookingResult.payment_id && (
                      <p><strong>Payment ID:</strong> {bookingResult.payment_id}</p>
                    )}
                  </div>
                  <p style={{marginTop: "1rem", fontSize: "0.9rem"}}>
                    A confirmation email has been sent to <strong>{formData.guest_email || "your email address"}</strong>.
                  </p>
                  <p style={{marginTop: "0.5rem", fontSize: "0.85rem"}}>
                    📬 Don't see it in your inbox? Please check your <strong>Promotions</strong>, <strong>Updates</strong>, or <strong>Spam</strong> folder.
                  </p>
                  <button onClick={() => navigate("/")} className="btn-primary" style={{marginTop: "1rem"}}>
                    Back to Home
                  </button>
                </div>
              )}

              {/* Show form only if no success */}
              {!success && (
                <form onSubmit={handleSubmit} className="booking-form">

                  {/* Room Type & Bed Count */}
                  <div className="form-group">
                    <label htmlFor="room_selection">Room Type *</label>
                    <select
                      id="room_selection"
                      name="room_selection"
                      value={formData.room_selection}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select room type</option>
                      <option value="executive">💼 Executive Room – 4 Guests</option>
                      <option value="suite">👑 Suite Room – 2 Guests</option>
                      <option value="classic">🏨 Classic Room – 2 Guests</option>
                      <optgroup label="👨‍👩‍👧‍👦 Executive Family Room">
                        <option value="executive_family_3">3 Guests – ₹4500/night</option>
                        <option value="executive_family_4">4 Guests – ₹5000/night</option>
                        <option value="executive_family_5">5 Guests – ₹5500/night</option>
                      </optgroup>
                    </select>
                  </div>

                  {/* Show availability & price for selected type */}
                  {selectedRoomInfo && (
                    <div className="alert info" style={{marginBottom:"1rem"}}>
                      <strong>{selectedRoomInfo.room_type_label}</strong>:
                      ₹{selectedRoomInfo.price_per_night}/night · {selectedRoomInfo.available} room(s) available
                    </div>
                  )}
                  <div className="form-group">
                    <label htmlFor="guest_name">Full Name *</label>
                    <input
                      type="text"
                      id="guest_name"
                      name="guest_name"
                      value={formData.guest_name}
                      onChange={handleChange}
                      required
                      placeholder="Enter your full name"
                    />
                  </div>

                  {/* Email & Phone */}
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="guest_email">Email *</label>
                      <input
                        type="email"
                        id="guest_email"
                        name="guest_email"
                        value={formData.guest_email}
                        onChange={handleChange}
                        required
                        placeholder="Enter your email"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="guest_phone">Phone *</label>
                      <input
                        type="tel"
                        id="guest_phone"
                        name="guest_phone"
                        value={formData.guest_phone}
                        onChange={handleChange}
                        required
                        placeholder="Enter your phone"
                      />
                    </div>
                  </div>

                  {/* Availability Info */}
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

                  {/* Check-in & Check-out Dates */}
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="check_in">Check-in Date *</label>
                      <input
                        type="date"
                        id="check_in"
                        name="check_in"
                        value={formData.check_in}
                        onChange={handleChange}
                        required
                        min={today}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="check_out">Check-out Date *</label>
                      <input
                        type="date"
                        id="check_out"
                        name="check_out"
                        value={formData.check_out}
                        onChange={handleChange}
                        required
                        min={formData.check_in || today}
                      />
                    </div>
                  </div>

                  {/* Price Preview */}
                  {pricePreview && (
                    <div className="price-preview">
                      <h4>💵 Price Summary</h4>
                      <p>
                        {pricePreview.nights} night(s) × ₹{pricePreview.pricePerNight} = 
                        <strong> ₹{pricePreview.total}</strong>
                      </p>
                    </div>
                  )}

                  {/* Submit Button */}
                  <button type="submit" className="btn-submit" disabled={submitting}>
                    {submitting ? "Processing..." : "Proceed to Payment"}
                  </button>
                  <p className="payment-note">
                    🔒 Secure payment powered by Razorpay
                  </p>
                </form>
              )}
            </div>

            {/* Info Sidebar */}
            <div className="booking-info">
              <div className="info-card">
                <h3>🏨 How It Works</h3>
                <p>1. Fill in your details</p>
                <p>2. Pick your check-in and check-out dates</p>
                <p>3. Complete payment</p>
                <p>4. We automatically assign an available room!</p>
              </div>

              <div className="info-card">
                <h3>🛏️ Room Features</h3>
                <p>✓ Air Conditioned</p>
                <p>✓ Attached Bathroom</p>
                <p>✓ Free WiFi</p>
                <p>✓ TV with Cable</p>
                <p>✓ Room Service</p>
              </div>

              <div className="info-card">
                <h3>📞 Need Help?</h3>
                <p>Call: +91 9036838482</p>
                <p>Email: newanusayadattalodge@gmail.com</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Booking;