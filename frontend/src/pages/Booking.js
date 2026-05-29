import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getAvailability, createBookingOrder, verifyPayment, reportPaymentFailure } from "../services/api";

function Booking() {
  const navigate = useNavigate();

  // State
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [bookingResult, setBookingResult] = useState(null);

  // Form data - simplified (no room type/bed count)
  const [formData, setFormData] = useState({
    guest_name: "",
    guest_email: "",
    guest_phone: "",
    check_in: "",
    check_out: ""
  });

  // Fetch availability on load
  useEffect(() => {
    const fetchAvailability = async () => {
      try {
        const data = await getAvailability();
        setAvailability(data);
      } catch (err) {
        console.error("Error fetching availability:", err);
      }
      setLoading(false);
    };
    fetchAvailability();
  }, []);

  // Handle input change
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (error) setError(null);
  };

  // Calculate total price
  const calculateTotal = () => {
    if (!availability || !formData.check_in || !formData.check_out) return null;

    const checkIn = new Date(formData.check_in);
    const checkOut = new Date(formData.check_out);
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));

    if (nights <= 0) return null;

    return {
      nights: nights,
      pricePerNight: availability.price_per_night,
      total: nights * availability.price_per_night
    };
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

    try {
      // Create booking order
      const orderResponse = await createBookingOrder(formData);
      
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
        name: "Grand Hotel",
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
                check_out: ""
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
        <p>Fill in your details and we'll assign an available AC room for you</p>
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
                  <p style={{marginTop: "1rem", fontSize: "0.9rem", color: "rgba(255,255,255,0.8)"}}>
                    A confirmation email has been sent to your email address.
                  </p>
                  <button onClick={() => navigate("/")} className="btn-primary" style={{marginTop: "1rem"}}>
                    Back to Home
                  </button>
                </div>
              )}

              {/* Show form only if no success */}
              {!success && (
                <form onSubmit={handleSubmit} className="booking-form">
                  {/* Guest Name */}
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
                <p>Call: +91 98765 43210</p>
                <p>Email: bookings@grandhotel.com</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Booking;