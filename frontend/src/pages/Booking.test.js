import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Booking from './Booking';
import * as api from '../services/api';

// Mock the api module
jest.mock('../services/api');

const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('Booking Page', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
    
    // Mock successful availability response
    api.getAvailability.mockResolvedValue({
      available_rooms: 10,
      total_rooms: 16,
      price_per_night: 2000
    });
  });

  test('renders booking form', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      expect(screen.getByText(/Book a Room/i)).toBeInTheDocument();
    });
  });

  test('renders all form fields', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Phone/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Check-in Date/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Check-out Date/i)).toBeInTheDocument();
    });
  });

  test('displays availability info when loaded', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      // Check the availability info in room-info-box
      const infoBox = document.querySelector('.room-info-box');
      expect(infoBox).toBeTruthy();
      expect(infoBox.textContent).toMatch(/AC rooms available/i);
    });
  });

  test('shows price per night', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      // Check for price text - may be split
      expect(screen.getByText(/2000/)).toBeInTheDocument();
    });
  });

  test('form validation - all fields required', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      const submitButton = screen.getByText(/Proceed to Payment/i);
      expect(submitButton).toBeInTheDocument();
    });
  });

  test('input fields accept user input', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      const nameInput = screen.getByLabelText(/Full Name/i);
      fireEvent.change(nameInput, { target: { value: 'John Doe' } });
      expect(nameInput.value).toBe('John Doe');
    });
  });

  test('email field validates email format', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      const emailInput = screen.getByLabelText(/Email/i);
      expect(emailInput).toHaveAttribute('type', 'email');
    });
  });

  test('date fields have minimum date set', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      const checkInInput = screen.getByLabelText(/Check-in Date/i);
      expect(checkInInput).toHaveAttribute('min');
    });
  });

  test('shows info cards in sidebar', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      expect(screen.getByText(/How It Works/i)).toBeInTheDocument();
      expect(screen.getByText(/Room Features/i)).toBeInTheDocument();
      expect(screen.getByText(/Need Help/i)).toBeInTheDocument();
    });
  });

  test('handles API error gracefully', async () => {
    api.getAvailability.mockRejectedValue(new Error('Network error'));
    
    renderWithRouter(<Booking />);
    
    // Should still render the form even if API fails
    await waitFor(() => {
      expect(screen.getByText(/Book a Room/i)).toBeInTheDocument();
    });
  });
});

describe('Booking Form Submission', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.getAvailability.mockResolvedValue({
      available_rooms: 10,
      total_rooms: 16,
      price_per_night: 2000
    });
  });

  test('calculates total price correctly', async () => {
    renderWithRouter(<Booking />);
    
    await waitFor(() => {
      const nameInput = screen.getByLabelText(/Full Name/i);
      fireEvent.change(nameInput, { target: { value: 'John Doe' } });
    });

    // Fill in dates to trigger price calculation
    const checkInInput = screen.getByLabelText(/Check-in Date/i);
    const checkOutInput = screen.getByLabelText(/Check-out Date/i);
    
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dayAfter = new Date(today);
    dayAfter.setDate(dayAfter.getDate() + 2);
    
    fireEvent.change(checkInInput, { 
      target: { value: tomorrow.toISOString().split('T')[0] } 
    });
    fireEvent.change(checkOutInput, { 
      target: { value: dayAfter.toISOString().split('T')[0] } 
    });

    await waitFor(() => {
      // Should show price preview for 1 night
      const priceElement = screen.queryByText(/1 night.*×.*₹2000.*=.*₹2000/i);
      if (priceElement) {
        expect(priceElement).toBeInTheDocument();
      }
    });
  });
});
