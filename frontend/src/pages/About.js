import React from "react";

function About() {
  return (
    <main className="main-content">
      <section className="page-header">
        <h1>About Us</h1>
        <p>Discover our story and commitment to excellence</p>
      </section>

      <section className="about-section">
        <div className="container">
          <div className="about-grid">
            <div className="about-image">
              <div className="image-placeholder">
                <img src="/images/about_hotel.jpeg" alt="About Anasuya Datta Hotel" />
              </div>
            </div>
            <div className="about-content">
              <h2>Our Story</h2>
              <p>
                Founded in 2010, Anasuya Datta has been a symbol of luxury and 
                comfort for over a decade. What started as a small boutique 
                property has grown into one of the most prestigious hospitality 
                establishments in the region.
              </p>
              <p>
                Located close to the Shri Ganagapur Temple, the lodge is a convenient
                choice for pilgrims and visitors seeking comfortable accommodation
                near the sacred site.
              </p>
              <p>
                Our commitment to excellence, attention to detail, and 
                dedication to guest satisfaction have earned us numerous 
                accolades and a loyal clientele from around the world.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="values-section">
        <div className="container">
          <h2>Our Values</h2>
          <div className="values-grid">
            <div className="value-card">
              <div className="value-icon">⭐</div>
              <h3>Excellence</h3>
              <p>We strive for perfection in every aspect of our service.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">❤️</div>
              <h3>Hospitality</h3>
              <p>Every guest is treated like family with warmth and care.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">🌿</div>
              <h3>Sustainability</h3>
              <p>Committed to eco-friendly practices and green initiatives.</p>
            </div>
            <div className="value-card">
              <div className="value-icon">🤝</div>
              <h3>Integrity</h3>
              <p>Transparency and honesty in all our dealings.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="team-section">
        <div className="container">
          <h2>Leadership — Owner & Founder</h2>
          <p className="section-subtitle">Meet the visionary behind our excellence</p>
          <div className="about-grid">
            <div className="about-image">
              <div className="image-placeholder">
                <img src="/images/owner.jpeg" alt="Bharat N Pujari" />
              </div>
            </div>
            <div className="about-content">
              <h2>Bharat N Pujari</h2>
              <p>
                Bharat N Pujari, son of Nandakumar Bhat Pujari. The hotel has been
                family-run for over 10 years, offering warm hospitality and
                trusted service to visitors and pilgrims. His tireless dedication,
                community spirit, and commitment to meaningful hospitality have
                transformed the property into a welcoming home for guests from
                near and far.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default About;