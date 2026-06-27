import axios from "axios";

// Backend URL - uses environment variable in production, localhost in development
const API_URL = process.env.REACT_APP_API_URL || "http://localhost:8000/api";

// Configure axios to send credentials (cookies) with requests
axios.defaults.withCredentials = true;

// ==================== AUTH API ====================

export const login = async (username, password) => {
  const response = await axios.post(`${API_URL}/auth/login/`, { username, password });
  return response.data;
};

export const logout = async () => {
  const response = await axios.post(`${API_URL}/auth/logout/`);
  return response.data;
};

export const checkAuth = async () => {
  const response = await axios.get(`${API_URL}/auth/check/`);
  return response.data;
};

// ==================== ADMIN API ====================

export const getAdminDashboard = async () => {
  const response = await axios.get(`${API_URL}/admin/dashboard/`);
  return response.data;
};

export const updateRoomPrice = async (price) => {
  const response = await axios.post(`${API_URL}/admin/update-price/`, { price });
  return response.data;
};

export const updateRoomPriceById = async (roomId, price) => {
  const response = await axios.post(`${API_URL}/admin/update-price/`, { room_id: roomId, price });
  return response.data;
};

export const updateRoomPriceByType = async (roomType, price, capacity = null) => {
  const payload = { room_type: roomType, price };
  if (capacity !== null && capacity !== "" && capacity !== undefined) {
    payload.capacity = capacity;
  }
  const response = await axios.post(`${API_URL}/admin/update-price/`, payload);
  return response.data;
};

export const completePastBookings = async () => {
  const response = await axios.post(`${API_URL}/admin/complete-past-bookings/`);
  return response.data;
};

// ==================== ROOMS API ====================

// Get booked rooms -- NEED TO USE IN ADMIN PANEL
export const getBookedRooms = async () => {
  const response = await axios.get(`${API_URL}/rooms/booked/`);
  return response.data;
};

// Get rooms summary (total, available, booked)
export const getRoomsSummary = async () => {
  const response = await axios.get(`${API_URL}/rooms/summary/`);
  return response.data;
};

// Get availability (for booking page)
export const getAvailability = async (checkIn, checkOut) => {
  let url = `${API_URL}/rooms/availability/`;
  if (checkIn && checkOut) {
    url += `?check_in=${checkIn}&check_out=${checkOut}`;
  }
  const response = await axios.get(url);
  return response.data;
};

// ==================== BOOKING API ====================

// Auto-assign and create booking (without payment)
export const createAutoAssignBooking = async (bookingData) => {
  const response = await axios.post(`${API_URL}/booking/auto-assign/`, bookingData);
  return response.data;
};

// ==================== PAYMENT API ====================

// Create booking order for Razorpay payment
export const createBookingOrder = async (bookingData) => {
  const response = await axios.post(`${API_URL}/payment/create-order/`, bookingData);
  return response.data;
};

// Verify payment after Razorpay checkout
export const verifyPayment = async (paymentData) => {
  const response = await axios.post(`${API_URL}/payment/verify/`, paymentData);
  return response.data;
};

// Report payment failure
export const reportPaymentFailure = async (failureData) => {
  const response = await axios.post(`${API_URL}/payment/failed/`, failureData);
  return response.data;
};

// ==================== CONTACT API ====================

// Send contact message
export const sendContactMessage = async (messageData) => {
  const response = await axios.post(`${API_URL}/contact/`, messageData);
  return response.data;
};


// Get all available rooms -- NOT USED
export const getAvailableRooms = async (filters = {}) => {
  const params = new URLSearchParams();
  
  if (filters.room_type) params.append("room_type", filters.room_type);
  if (filters.check_in) params.append("check_in", filters.check_in);
  if (filters.check_out) params.append("check_out", filters.check_out);

  const response = await axios.get(`${API_URL}/rooms/available/?${params.toString()}`);
  return response.data;
};

// Check room availability for specific dates -- NOT USED
export const checkRoomAvailability = async (roomId, checkIn, checkOut) => {
  const params = new URLSearchParams();
  if (checkIn) params.append("check_in", checkIn);
  if (checkOut) params.append("check_out", checkOut);

  const response = await axios.get(`${API_URL}/rooms/${roomId}/check-availability/?${params.toString()}`);
  return response.data;
};

// Create a new booking --NOT USED
export const createBooking = async (roomId, bookingData) => {
  const response = await axios.post(`${API_URL}/rooms/${roomId}/book/`, bookingData);
  return response.data;
};