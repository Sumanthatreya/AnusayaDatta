import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Home from './Home';

// Mock the api module
jest.mock('../services/api', () => ({
  getAvailability: jest.fn()
}));

// Wrapper to provide router context
const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('Home Page', () => {
  test('renders hero section with Anasuya Datta name', () => {
    renderWithRouter(<Home />);
    expect(screen.getByText(/Anasuya Datta/i)).toBeInTheDocument();
  });

  test('renders navigation buttons', () => {
    renderWithRouter(<Home />);
    expect(screen.getByText(/Explore Rooms/i)).toBeInTheDocument();
    expect(screen.getByText(/Book Your Stay/i)).toBeInTheDocument();
  });

  test('renders gallery section', () => {
    renderWithRouter(<Home />);
    expect(screen.getByText(/Explore Our Anasuya Datta/i)).toBeInTheDocument();
  });

  test('renders room info section', () => {
    renderWithRouter(<Home />);
    expect(screen.getByText(/Our Rooms/i)).toBeInTheDocument();
  });

  test('renders CTA section', () => {
    renderWithRouter(<Home />);
    expect(screen.getByText(/Ready to Book Your Stay/i)).toBeInTheDocument();
  });

  test('gallery images are clickable', () => {
    renderWithRouter(<Home />);
    const galleryImages = screen.getAllByRole('img');
    expect(galleryImages.length).toBeGreaterThan(0);
  });

  test('clicking gallery image opens modal', async () => {
    renderWithRouter(<Home />);
    
    await waitFor(() => {
      const galleryItems = document.querySelectorAll('.gallery-item');
      expect(galleryItems.length).toBeGreaterThan(0);
    });
    
    const galleryItems = document.querySelectorAll('.gallery-item');
    fireEvent.click(galleryItems[0]);
    
    await waitFor(() => {
      const modal = document.querySelector('.image-modal');
      expect(modal).toBeTruthy();
    });
  });

  test('modal closes when close button clicked', async () => {
    renderWithRouter(<Home />);
    
    await waitFor(() => {
      const galleryItems = document.querySelectorAll('.gallery-item');
      expect(galleryItems.length).toBeGreaterThan(0);
    });
    
    const galleryItems = document.querySelectorAll('.gallery-item');
    fireEvent.click(galleryItems[0]);
    
    await waitFor(() => {
      const closeButton = document.querySelector('.modal-close');
      expect(closeButton).toBeTruthy();
    });
    
    const closeButton = document.querySelector('.modal-close');
    fireEvent.click(closeButton);
    
    await waitFor(() => {
      const modal = document.querySelector('.image-modal');
      expect(modal).toBeFalsy();
    });
  });

  test('navigation links have correct paths', () => {
    renderWithRouter(<Home />);
    const roomsLink = screen.getByText(/Explore Rooms/i).closest('a');
    const bookingLink = screen.getByText(/Book Your Stay/i).closest('a');
    
    expect(roomsLink).toHaveAttribute('href', '/rooms');
    expect(bookingLink).toHaveAttribute('href', '/booking');
  });
});
