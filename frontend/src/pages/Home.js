import React, { useState } from "react";
import { Link } from "react-router-dom";

const galleryImages = [
  {
    id: 1,
    src: "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80",
    title: "Hotel Exterior",
    description: "Our stunning beachfront property features modern architecture with traditional elegance. The grand entrance welcomes guests to a world of luxury.",
    className: "gallery-item-large"
  },
  {
    id: 2,
    src: "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=600&q=80",
    title: "Luxury Suite",
    description: "Spacious suites with panoramic views, king-size beds, and premium amenities. Perfect for those seeking the ultimate comfort.",
    className: ""
  },
  {
    id: 3,
    src: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&q=80",
    title: "Deluxe Room",
    description: "Elegantly appointed rooms featuring contemporary design, plush bedding, and modern conveniences for a restful stay.",
    className: ""
  },
  {
    id: 4,
    src: "https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&q=80",
    title: "Swimming Pool",
    description: "Our infinity pool offers breathtaking views and a serene atmosphere. Enjoy poolside service and refreshing cocktails.",
    className: ""
  },
  {
    id: 5,
    src: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?w=600&q=80",
    title: "Fine Dining",
    description: "Experience culinary excellence at our award-winning restaurant. Our chefs create exquisite dishes using locally sourced ingredients.",
    className: ""
  },
  {
    id: 6,
    src: "https://images.unsplash.com/photo-1540541338287-41700207dee6?w=800&q=80",
    title: "Spa & Wellness",
    description: "Rejuvenate your body and mind at our world-class spa. Enjoy a range of treatments designed to relax and restore.",
    className: "gallery-item-wide"
  }
];

function Home() {
  const [selectedImage, setSelectedImage] = useState(null);

  const openModal = (image) => {
    setSelectedImage(image);
  };

  const closeModal = () => {
    setSelectedImage(null);
  };

  return (
    <main className="main-content">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <h1>Hotel</h1>
          <p>Where luxury meets comfort. Experience world-class hospitality and create unforgettable memories.</p>
          <div className="hero-buttons">
            <Link to="/rooms" className="btn-primary">Explore Rooms</Link>
            <Link to="/booking" className="btn-secondary">Book Your Stay</Link>
          </div>
        </div>
      </section>

      {/* Gallery Section */}
      <section className="gallery-section">
        <div className="container">
          <h2>Explore Our Hotel</h2>
          <p className="section-subtitle">Take a glimpse into the luxury that awaits you</p>
          <div className="gallery-grid">
            {galleryImages.map((image) => (
              <div 
                key={image.id}
                className={`gallery-item ${image.className}`}
                onClick={() => openModal(image)}
              >
                <img src={image.src} alt={image.title} />
                <div className="gallery-overlay">
                  <span>{image.title}</span>
                  <span className="click-hint">Click for details</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Image Modal */}
      {selectedImage && (
        <div className="image-modal-overlay" onClick={closeModal}>
          <div className="image-modal" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={closeModal}>&times;</button>
            <img src={selectedImage.src} alt={selectedImage.title} />
            <div className="modal-content">
              <h3>{selectedImage.title}</h3>
              <p>{selectedImage.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* Room Info Section */}
      <section className="room-types-section">
        <div className="container">
          <h2>Our Rooms</h2>
          <p className="section-subtitle">16 comfortable AC rooms available</p>
          <div className="room-types-grid">
            <div className="room-type-preview">
              <span className="room-emoji">❄️</span>
              <h3>AC Room</h3>
              <p>₹2,000/night</p>
            </div>
            <div className="room-type-preview">
              <span className="room-emoji">📺</span>
              <h3>Cable TV</h3>
              <p>Entertainment</p>
            </div>
            <div className="room-type-preview">
              <span className="room-emoji">📶</span>
              <h3>Free WiFi</h3>
              <p>High Speed</p>
            </div>
            <div className="room-type-preview">
              <span className="room-emoji">🚿</span>
              <h3>Attached Bath</h3>
              <p>Hot Water</p>
            </div>
          </div>
          <div className="section-cta">
            <Link to="/rooms" className="btn-primary">View Room Details</Link>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="cta-section">
        <div className="container">
          <h2>Ready to Book Your Stay?</h2>
          <p>Reserve your room now and experience unforgettable luxury.</p>
          <Link to="/booking" className="btn-primary btn-large">Book Now</Link>
        </div>
      </section>
    </main>
  );
}

export default Home;