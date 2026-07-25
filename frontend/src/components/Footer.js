import React from 'react';
import '../App.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-section">
          <h3>Anasuya Datta</h3>
          <p>Experience luxury and comfort at its finest. Your perfect getaway awaits.</p>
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
            <li><a href="#">Swimming Pool</a></li>
              {/* Removed temple mention as it will be added to the About page */}
          </ul>
        </div>
        
        <div className="footer-section">
          <h4>Contact Us</h4>
          <ul className="contact-info">
            <li>📍 Shri Anasuya Datta Lodge, Ghangapur</li>
            <li>📞 +91 9036838482</li>
            <li>✉️ newanusayadattalodge@gmail.com</li>
            <li>🕐 24/7 Available</li>
          </ul>
        </div>
        
        <div className="footer-section footer-map-section">
          <h4>Find Us</h4>
          <div className="footer-map">
            <div className="map-link">
              <a href="https://maps.app.goo.gl/GUdiuex8yRp9wBJL9?g_st=aw" target="_blank" rel="noreferrer">View location on Google Maps</a>
            </div>
          </div>
        </div>
      </div>
      
      <div className="footer-bottom">
          <p>&copy; 2026 Anasuya Datta. All rights reserved.</p>
      </div>
    </footer>
  );
}

export default Footer;