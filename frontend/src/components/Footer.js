import React from 'react';
import '../App.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-section">
          <h3>🏨 Grand Hotel</h3>
          <p>Experience luxury and comfort at its finest. Your perfect getaway awaits.</p>
          <div className="social-links">
            <a href="#" aria-label="Facebook">📘</a>
            <a href="#" aria-label="Twitter">🐦</a>
            <a href="#" aria-label="Instagram">📷</a>
            <a href="#" aria-label="LinkedIn">💼</a>
          </div>
        </div>
        
        <div className="footer-section">
          <h4>Quick Links</h4>
          <ul>
            <li><a href="/">Home</a></li>
            <li><a href="/rooms">Our Rooms</a></li>
            <li><a href="/booking">Book Now</a></li>
            <li><a href="/about">About Us</a></li>
          </ul>
        </div>
        
        <div className="footer-section">
          <h4>Services</h4>
          <ul>
            <li><a href="#">Room Service</a></li>
            <li><a href="#">Restaurant</a></li>
            <li><a href="#">Spa & Wellness</a></li>
            <li><a href="#">Conference Hall</a></li>
          </ul>
        </div>
        
        <div className="footer-section">
          <h4>Contact Us</h4>
          <ul className="contact-info">
            <li>📍 123 Hotel Street, City</li>
            <li>📞 +91 98765 43210</li>
            <li>✉️ info@grandhotel.com</li>
            <li>🕐 24/7 Available</li>
          </ul>
        </div>
      </div>
      
      <div className="footer-bottom">
        <p>&copy; 2026 Grand Hotel. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;