import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Rooms from './Rooms';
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

describe('Rooms Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    
    api.getAvailability.mockResolvedValue({
      available_rooms: 12,
      total_rooms: 16,
      price_per_night: 2000
    });
  });

  test('renders page header', async () => {
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      expect(screen.getByText(/Our Rooms/i)).toBeInTheDocument();
    });
  });

  test('displays room showcase', async () => {
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      // Use getAllByText since 'AC Room' appears multiple times
      const acRoomElements = screen.getAllByText(/AC Room/i);
      expect(acRoomElements.length).toBeGreaterThan(0);
    });
  });

  test('shows room amenities', async () => {
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      // Use getAllByText for text that appears multiple times
      const airCondElements = screen.getAllByText(/Air Conditioning/i);
      expect(airCondElements.length).toBeGreaterThan(0);
      const wifiElements = screen.getAllByText(/Free WiFi/i);
      expect(wifiElements.length).toBeGreaterThan(0);
    });
  });

  test('displays price correctly', async () => {
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      // Price is split across span elements
      const priceElements = screen.getAllByText(/2000/i);
      expect(priceElements.length).toBeGreaterThan(0);
    });
  });

  test('shows availability status', async () => {
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      // Check for availability container with class
      const availableSpan = document.querySelector('.available');
      expect(availableSpan).toBeTruthy();
      expect(availableSpan.textContent).toMatch(/12.*of.*16.*rooms available/i);
    });
  });

  test('renders Book Now button', async () => {
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      const bookButton = screen.getByText(/Book Now/i);
      expect(bookButton).toBeInTheDocument();
      expect(bookButton.closest('a')).toHaveAttribute('href', '/booking');
    });
  });

  test('shows info cards', async () => {
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      // Use more specific selectors
      expect(screen.getByRole('heading', { name: /Check-in \/ Check-out/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /Policies/i })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /Complimentary/i })).toBeInTheDocument();
    });
  });

  test('handles loading state', () => {
    api.getAvailability.mockImplementation(() => new Promise(() => {})); // Never resolves
    
    renderWithRouter(<Rooms />);
    
    expect(screen.getByText(/Loading rooms/i)).toBeInTheDocument();
  });

  test('handles error state', async () => {
    api.getAvailability.mockRejectedValue(new Error('Network error'));
    
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      expect(screen.getByText(/Failed to load rooms/i)).toBeInTheDocument();
    });
  });

  test('shows unavailable message when no rooms', async () => {
    api.getAvailability.mockResolvedValue({
      available_rooms: 0,
      total_rooms: 16,
      price_per_night: 2000
    });
    
    renderWithRouter(<Rooms />);
    
    await waitFor(() => {
      expect(screen.getByText(/No rooms available today/i)).toBeInTheDocument();
    });
  });
});
