import React, { useState } from "react";
import { Link } from "react-router-dom";

const galleryImages = [
  {
    id: 1,
    src: "/images/main_background.PNG",
    title: "Anasuya Datta Exterior",
    description: "Our stunning beachfront property features modern architecture with traditional elegance. The grand entrance welcomes guests to a world of luxury.",
    className: "gallery-item-large"
  },
  {
    id: 2,
    src: "/images/IMG_2038.PNG",
    title: "Luxury Suite",
    description: "Spacious suites with panoramic views, king-size beds, and premium amenities. Perfect for those seeking the ultimate comfort.",
    className: ""
  },
  {
    id: 3,
    src: "/images/IMG_2039.PNG",
    title: "Deluxe Room",
    description: "Elegantly appointed rooms featuring contemporary design, plush bedding, and modern conveniences for a restful stay.",
    className: ""
  },
  {
    id: 4,
    src: "/images/pool.PNG",
    title: "Swimming Pool",
    description: "Our infinity pool offers breathtaking views and a serene atmosphere. Enjoy poolside service and refreshing cocktails.",
    className: ""
  },
  {
    id: 5,
    src: "/images/IMG_2040.PNG"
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
          <h1>Anasuya Datta</h1>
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
          <h2>Explore Our Anasuya Datta Lodge</h2>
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
                  {image.id !== 5 && image.id !== 6 && (
                    <span className="click-hint">Click for details</span>
                  )}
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
              <p>Refreshing cool comfort</p>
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