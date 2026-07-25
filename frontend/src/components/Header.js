import React, { useState } from "react";
import "../App.css"

import { Link, useLocation } from "react-router-dom";

function Header({ user }) {
  const location = useLocation();
  const [showDropdown, setShowDropdown] = useState(false);

  return (
    <header className="header">
      <div className="header-container">
        <div className="logo">
          <Link to="/"><h1>Anasuya Datta</h1></Link>
        </div>
        <nav className="nav-menu">
          <ul>
            <li><Link to="/" className={location.pathname === "/" ? "active" : ""}>Home</Link></li>
            <li><Link to="/rooms" className={location.pathname === "/rooms" ? "active" : ""}>Rooms</Link></li>
            <li><Link to="/booking" className={location.pathname === "/booking" ? "active" : ""}>Booking</Link></li>
            <li><Link to="/about" className={location.pathname === "/about" ? "active" : ""}>About</Link></li>
            <li><Link to="/contact" className={location.pathname === "/contact" ? "active" : ""}>Contact</Link></li>
            {user && (
              <li><Link to="/admin" className={location.pathname === "/admin" ? "active" : ""}>Admin</Link></li>
            )}
          </ul>
        </nav>
        <div className="header-actions">
          {user ? (
            <Link to="/admin" className="btn-login">Dashboard</Link>
          ) : (
            <div className="menu-dropdown-container">
              <button 
                className="menu-dropdown-btn" 
                onClick={() => setShowDropdown(!showDropdown)}
                aria-label="Menu"
              >
                ☰
              </button>
              {showDropdown && (
                <div className="menu-dropdown">
                  <Link to="/login" onClick={() => setShowDropdown(false)}>Staff Portal</Link>
                </div>
              )}
            </div>
          )}
          <Link to="/booking" className="btn-book">Book Now</Link>
        </div>
      </div>
    </header>
  );
}

export default Header;